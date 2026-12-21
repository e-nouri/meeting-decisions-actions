import { z } from "zod";

// The names in infra/litellm/config.yaml. That file gives the real models.
const EXTRACT_MODEL = "extract";
const JUDGE_MODEL = "judge";

/** A model call that failed. The message never has the answer of LiteLLM: it can repeat the transcript. */
export class ModelError extends Error {
  override name = "ModelError";
}

export type Tokens = { input: number; output: number };

/** "noul" gives the probability that the answer is yes. "choice" gives a probability for each label. */
export type Question =
  | { type: "noul"; instructions: string }
  | { type: "choice"; instructions: string; criteria: Record<string, string> };

type AnswerTo<Q extends Question> = Q extends { type: "choice"; criteria: infer C }
  ? { type: "choice"; choice: keyof C & string; confidence: number; probabilities: Record<keyof C & string, number> }
  : { type: "noul"; noul: number };

const Probability = z.number().min(0).max(1);

const ChatAnswer = z.object({
  choices: z.tuple([z.object({ finish_reason: z.string(), message: z.object({ content: z.string() }) })], z.unknown()),
  usage: z.object({ prompt_tokens: z.number(), completion_tokens: z.number() }),
});

function answerSchema(question: Question) {
  if (question.type === "noul") return z.object({ type: z.literal("noul"), noul: Probability });
  const label = z.enum(Object.keys(question.criteria));
  return z.object({
    type: z.literal("choice"),
    choice: label,
    confidence: Probability,
    probabilities: z.record(label, Probability),
  });
}

/** The only code that calls the models. Each call goes through LiteLLM. */
export function openModels(options: { url: string; key: string; timeoutMs?: number }) {
  const { url, key, timeoutMs = 10 * 60_000 } = options;

  async function post<T>(path: string, body: unknown, schema: z.ZodType<T>): Promise<T> {
    let status: number;
    let text: string;
    try {
      const response = await fetch(new URL(path, url), {
        method: "POST",
        headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      status = response.status;
      text = await response.text();
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      throw new ModelError(`${path}: ${timedOut ? "no answer in time" : "LiteLLM is not available"}`);
    }
    if (status !== 200) throw new ModelError(`${path}: status ${status}`);
    return parse(path, text, schema);
  }

  return {
    /** Clairic reads the text and fills the schema. The text is data: only the instructions tell the model what to do. */
    async extract<T>(request: { instructions: string; text: string; schema: z.ZodType<T> }) {
      const path = "/v1/chat/completions";
      const answer = await post(
        path,
        {
          model: EXTRACT_MODEL,
          temperature: 0,
          messages: [
            { role: "system", content: request.instructions },
            { role: "user", content: request.text },
          ],
          response_format: {
            type: "json_schema",
            json_schema: { name: "extraction", strict: true, schema: z.toJSONSchema(request.schema) },
          },
        },
        ChatAnswer,
      );
      const [choice] = answer.choices;
      // A cut answer can lose results and still look correct.
      if (choice.finish_reason !== "stop") throw new ModelError(`${path}: the answer is not complete`);
      const tokens: Tokens = { input: answer.usage.prompt_tokens, output: answer.usage.completion_tokens };
      return { value: parse(path, choice.message.content, request.schema), tokens };
    },

    /** Clef answers typed questions about the state. It gives probabilities and writes no text. */
    async judge<const Q extends Record<string, Question>>(request: { state: string; questions: Q }) {
      const shape = Object.fromEntries(Object.entries(request.questions).map(([name, q]) => [name, answerSchema(q)]));
      const answer = await post(
        "/v1/systemone",
        { model: JUDGE_MODEL, ...request },
        z.object({
          answers: z.object(shape),
          usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }),
        }),
      );
      const tokens: Tokens = { input: answer.usage.input_tokens, output: answer.usage.output_tokens };
      // The schema above comes from the questions, so the answers have these types.
      return { answers: answer.answers as { [K in keyof Q]: AnswerTo<Q[K]> }, tokens };
    },
  };
}

function parse<T>(path: string, text: string, schema: z.ZodType<T>): T {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ModelError(`${path}: the answer is not JSON`);
  }
  const result = schema.safeParse(json);
  if (!result.success) throw new ModelError(`${path}: the answer does not match the schema`);
  return result.data;
}
