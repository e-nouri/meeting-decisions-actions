import { z } from "zod";
import {
  ChatRole,
  type ExtractRequest,
  type Extraction,
  FinishReason,
  type JudgeRequest,
  type Judgement,
  Model,
  ModelFailure,
  ModelRoute,
  type Question,
  QuestionType,
  type Questions,
  ResponseFormat,
} from "../types/models.ts";

/** A model call that failed. It never has the answer of LiteLLM: that answer can repeat the transcript. */
export class ModelError extends Error {
  override name = "ModelError";
  readonly route: ModelRoute;
  readonly failure: ModelFailure;
  readonly status: number | undefined;

  constructor(route: ModelRoute, failure: ModelFailure, status?: number) {
    super(`${route}: ${failure}${status === undefined ? "" : ` (status ${status})`}`);
    this.route = route;
    this.failure = failure;
    this.status = status;
  }
}

const Probability = z.number().min(0).max(1);

const ChatResponse = z.object({
  choices: z.tuple([z.object({ finish_reason: z.string(), message: z.object({ content: z.string() }) })], z.unknown()),
  usage: z.object({ prompt_tokens: z.number(), completion_tokens: z.number() }),
});

function answerSchema(question: Question) {
  if (question.type === QuestionType.YesNo) {
    return z.object({ type: z.literal(QuestionType.YesNo), noul: Probability });
  }
  const label = z.enum(Object.keys(question.criteria));
  return z.object({
    type: z.literal(QuestionType.Choice),
    choice: label,
    confidence: Probability,
    probabilities: z.record(label, Probability),
  });
}

/** The only code that calls the models. Each call goes through LiteLLM. */
export function openModels(options: { url: string; key: string; timeoutMs?: number }) {
  const { url, key, timeoutMs = 10 * 60_000 } = options;

  async function post<T>(route: ModelRoute, body: unknown, schema: z.ZodType<T>): Promise<T> {
    let status: number;
    let text: string;
    try {
      const response = await fetch(new URL(route, url), {
        method: "POST",
        headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      status = response.status;
      text = await response.text();
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      throw new ModelError(route, timedOut ? ModelFailure.Timeout : ModelFailure.Unavailable);
    }
    if (status !== 200) throw new ModelError(route, ModelFailure.Refused, status);
    return parse(route, text, schema);
  }

  return {
    /** Clairic reads the text and fills the schema. The text is data: only the instructions tell the model what to do. */
    async extract<T>(request: ExtractRequest<T>): Promise<Extraction<T>> {
      const route = ModelRoute.Chat;
      const response = await post(
        route,
        {
          model: Model.Extract,
          temperature: 0,
          messages: [
            { role: ChatRole.System, content: request.instructions },
            { role: ChatRole.User, content: request.text },
          ],
          response_format: {
            type: ResponseFormat.JsonSchema,
            json_schema: { name: "extraction", strict: true, schema: z.toJSONSchema(request.schema) },
          },
        },
        ChatResponse,
      );
      const [choice] = response.choices;
      // A cut answer can lose results and still look correct.
      if (choice.finish_reason !== FinishReason.Stop) throw new ModelError(route, ModelFailure.Incomplete);
      return {
        value: parse(route, choice.message.content, request.schema),
        tokens: { input: response.usage.prompt_tokens, output: response.usage.completion_tokens },
      };
    },

    /** Clef answers typed questions about the state. It gives probabilities and writes no text. */
    async judge<const Q extends Questions>(request: JudgeRequest<Q>): Promise<Judgement<Q>> {
      const shape = Object.fromEntries(Object.entries(request.questions).map(([name, q]) => [name, answerSchema(q)]));
      const response = await post(
        ModelRoute.SystemOne,
        { model: Model.Judge, ...request },
        z.object({
          answers: z.object(shape),
          usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }),
        }),
      );
      return {
        // The schema above comes from the questions, so the answers have these types.
        answers: response.answers as Judgement<Q>["answers"],
        tokens: { input: response.usage.input_tokens, output: response.usage.output_tokens },
      };
    },
  };
}

function parse<T>(route: ModelRoute, text: string, schema: z.ZodType<T>): T {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ModelError(route, ModelFailure.NotJson);
  }
  const result = schema.safeParse(json);
  if (!result.success) throw new ModelError(route, ModelFailure.WrongShape);
  return result.data;
}
