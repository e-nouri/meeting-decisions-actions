// The types that more than one file of the API uses.
// Node runs this code without a build and cannot run a TypeScript "enum".
// So an enum here is a constant object and a type with the same name, as Prisma does.
import { z } from "zod";

// ---- The routes of the API ----

export const ApiRoute = { Health: "/health", Users: "/users" } as const;
export type ApiRoute = (typeof ApiRoute)[keyof typeof ApiRoute];

// ---- The queue ----

export const Queue = { Extract: "extract" } as const;
export type Queue = (typeof Queue)[keyof typeof Queue];

// Only identifiers. The queue tables have no row-level security, so transcript text must never be here.
export const ExtractJob = z.strictObject({
  organizationId: z.string(),
  meetingId: z.string(),
});
export type ExtractJob = z.infer<typeof ExtractJob>;

// ---- The models ----

/** The names in infra/litellm/config.yaml. That file gives the real models. */
export const Model = { Extract: "extract", Judge: "judge" } as const;
export type Model = (typeof Model)[keyof typeof Model];

export const ModelRoute = { Chat: "/v1/chat/completions", SystemOne: "/v1/systemone" } as const;
export type ModelRoute = (typeof ModelRoute)[keyof typeof ModelRoute];

export const ModelFailure = {
  Unavailable: "LiteLLM is not available",
  Timeout: "no answer in time",
  Refused: "LiteLLM refused the request",
  NotJson: "the answer is not JSON",
  WrongShape: "the answer does not match the schema",
  Incomplete: "the answer is not complete",
} as const;
export type ModelFailure = (typeof ModelFailure)[keyof typeof ModelFailure];

export type Tokens = { input: number; output: number };

export type ExtractRequest<T> = { instructions: string; text: string; schema: z.ZodType<T> };
export type Extraction<T> = { value: T; tokens: Tokens };

/** The values are the words of the System One API. */
export const QuestionType = { YesNo: "noul", Choice: "choice" } as const;
export type QuestionType = (typeof QuestionType)[keyof typeof QuestionType];

export type YesNoQuestion = { type: typeof QuestionType.YesNo; instructions: string };
/** The criteria give a description for each label. */
export type ChoiceQuestion = {
  type: typeof QuestionType.Choice;
  instructions: string;
  criteria: Record<string, string>;
};
export type Question = YesNoQuestion | ChoiceQuestion;
export type Questions = Record<string, Question>;

/** "noul" is the probability that the answer is yes. */
export type YesNoAnswer = { type: typeof QuestionType.YesNo; noul: number };
export type ChoiceAnswer<Label extends string> = {
  type: typeof QuestionType.Choice;
  choice: Label;
  confidence: number;
  probabilities: Record<Label, number>;
};
export type AnswerTo<Q extends Question> = Q extends ChoiceQuestion
  ? ChoiceAnswer<keyof Q["criteria"] & string>
  : YesNoAnswer;

export type JudgeRequest<Q extends Questions> = { state: string; questions: Q };
export type Judgement<Q extends Questions> = { answers: { [Name in keyof Q]: AnswerTo<Q[Name]> }; tokens: Tokens };

// ---- The chat format of LiteLLM ----

export const ChatRole = { System: "system", User: "user" } as const;
export type ChatRole = (typeof ChatRole)[keyof typeof ChatRole];

export const ResponseFormat = { JsonSchema: "json_schema" } as const;
export type ResponseFormat = (typeof ResponseFormat)[keyof typeof ResponseFormat];

/** The model stopped by itself. Each other reason means a cut answer. */
export const FinishReason = { Stop: "stop", Length: "length" } as const;
export type FinishReason = (typeof FinishReason)[keyof typeof FinishReason];

// ---- The users ----

/** A user as the login shows them. */
export const LoginUser = z.strictObject({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  organization: z.string(),
});
export type LoginUser = z.infer<typeof LoginUser>;
