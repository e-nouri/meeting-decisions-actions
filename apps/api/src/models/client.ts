import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createTypeSafeAi } from "@ai-sdk/typesafe-ai";
import {
  APICallError,
  experimental_decide as decide,
  generateText,
  InvalidResponseDataError,
  JSONParseError,
  NoObjectGeneratedError,
  Output,
} from "ai";
import {
  type ExtractRequest,
  type Extraction,
  type JudgeRequest,
  type Judgement,
  Model,
  ModelFailure,
  ModelRoute,
  type Questions,
  type Tokens,
} from "../types/models.ts";

/** A model call that failed. It never has the error of the AI SDK: that error contains the transcript. */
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

/** False when the same call would give the same failure: a new try would only use tokens. */
export function canTryAgain({ failure, status }: ModelError): boolean {
  if (failure === ModelFailure.Refused) return status === undefined || status === 429 || status >= 500;
  return failure === ModelFailure.Unavailable || failure === ModelFailure.Timeout;
}

export type Models = ReturnType<typeof openModels>;

/** The only code that calls the models. Each call goes through LiteLLM. */
export function openModels(options: { url: string; key: string; timeoutMs?: number }) {
  const { url, key: apiKey, timeoutMs = 10 * 60_000 } = options;
  const baseURL = new URL("/v1", url).href;
  const chat = createOpenAICompatible({ name: "litellm", baseURL, apiKey, supportsStructuredOutputs: true });
  const systemOne = createTypeSafeAi({ baseURL, apiKey });
  // No retry here: the queue already tries a failed job again.
  const limits = () => ({ maxRetries: 0, abortSignal: AbortSignal.timeout(timeoutMs) });

  return {
    /** Clairic reads the text and fills the schema. The text is data: only the instructions tell the model what to do. */
    async extract<T>(request: ExtractRequest<T>): Promise<Extraction<T>> {
      return withoutTranscript(ModelRoute.Chat, async () => {
        const result = await generateText({
          ...limits(),
          model: chat(Model.Extract),
          temperature: 0,
          instructions: request.instructions,
          prompt: request.text,
          output: Output.object({ schema: request.schema }),
        });
        // A cut answer can lose results and still look correct.
        if (result.finishReason !== "stop") throw new ModelError(ModelRoute.Chat, ModelFailure.Incomplete);
        return { value: result.output as T, tokens: countTokens(ModelRoute.Chat, result) };
      });
    },

    /** Clef answers typed questions about the state. It gives probabilities and writes no text. */
    async judge<const Q extends Questions>({ state, questions }: JudgeRequest<Q>): Promise<Judgement<Q>> {
      return withoutTranscript(ModelRoute.SystemOne, async () => {
        const result = await decide({ ...limits(), model: systemOne.decisionModel(Model.Judge), state, questions });
        return { answers: result.answers, tokens: countTokens(ModelRoute.SystemOne, result) };
      });
    },
  };
}

/** LiteLLM calculates the cost from the price of the model. Without a price, it does not send this header. */
const COST_HEADER = "x-litellm-response-cost";

type Answer = {
  usage: { inputTokens: number | undefined; outputTokens: number | undefined };
  response: { headers?: Record<string, string> | undefined };
};

/** We show the tokens to the user, so an answer without them is not complete. */
function countTokens(route: ModelRoute, { usage: { inputTokens, outputTokens }, response }: Answer): Tokens {
  if (inputTokens === undefined || outputTokens === undefined) throw new ModelError(route, ModelFailure.WrongShape);
  const cost = Number(response.headers?.[COST_HEADER] ?? Number.NaN);
  return { input: inputTokens, output: outputTokens, cost: Number.isFinite(cost) ? cost : null };
}

/** Replaces each error of the AI SDK. Do not add the first error as the "cause": the logs would print it. */
async function withoutTranscript<T>(route: ModelRoute, call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof ModelError) throw error;
    const status = APICallError.isInstance(error) && error.statusCode !== 200 ? error.statusCode : undefined;
    throw new ModelError(route, failureOf(error), status);
  }
}

function failureOf(error: unknown): ModelFailure {
  if (error instanceof Error && error.name === "TimeoutError") return ModelFailure.Timeout;
  if (InvalidResponseDataError.isInstance(error)) return ModelFailure.WrongShape;
  if (NoObjectGeneratedError.isInstance(error)) {
    if (error.finishReason !== "stop") return ModelFailure.Incomplete;
    return JSONParseError.isInstance(error.cause) ? ModelFailure.NotJson : ModelFailure.WrongShape;
  }
  if (APICallError.isInstance(error)) {
    if (error.statusCode === undefined) return ModelFailure.Unavailable;
    if (error.statusCode !== 200) return ModelFailure.Refused;
    return JSONParseError.isInstance(error.cause) ? ModelFailure.NotJson : ModelFailure.WrongShape;
  }
  return ModelFailure.Unknown;
}
