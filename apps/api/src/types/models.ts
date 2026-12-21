import type { Experimental_DecisionQuestion, Experimental_DecisionResult } from "ai";
import type { z } from "zod";
import type { EnumOf } from "./enum.ts";

/** The names in infra/litellm/config.yaml. That file gives the real models. */
export const Model = { Extract: "extract", Judge: "judge" } as const;
export type Model = EnumOf<typeof Model>;

export const ModelRoute = { Chat: "/v1/chat/completions", SystemOne: "/v1/systemone" } as const;
export type ModelRoute = EnumOf<typeof ModelRoute>;

export const ModelFailure = {
  Unavailable: "LiteLLM is not available",
  Timeout: "no answer in time",
  Refused: "LiteLLM refused the request",
  NotJson: "the answer is not JSON",
  WrongShape: "the answer does not match the schema",
  Incomplete: "the answer is not complete",
  Unknown: "the call failed for another reason",
} as const;
export type ModelFailure = EnumOf<typeof ModelFailure>;

/** The tokens of a call, and their cost in US dollars. The cost is null if LiteLLM does not know the price. */
export type Tokens = { input: number; output: number; cost: number | null };

export type ExtractRequest<T> = { instructions: string; text: string; schema: z.ZodType<T> };
export type Extraction<T> = { value: T; tokens: Tokens };

/** The words of the AI SDK. It translates them for the System One API. */
export const QuestionType = { YesNo: "boolean", Choice: "choice" } as const;
export type QuestionType = EnumOf<typeof QuestionType>;

export type Questions = Record<string, Extract<Experimental_DecisionQuestion, { type: QuestionType }>>;
export type JudgeRequest<Q extends Questions> = { state: string; questions: Q };
export type Judgement<Q extends Questions> = { answers: Experimental_DecisionResult<Q>["answers"]; tokens: Tokens };
