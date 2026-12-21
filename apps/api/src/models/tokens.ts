import type { Tokens } from "../types/models.ts";

export const noTokens: Tokens = { input: 0, output: 0, cost: 0 };

/** If one cost is not known, the total is not known. */
export const addTokens = (a: Tokens, b: Tokens): Tokens => ({
  input: a.input + b.input,
  output: a.output + b.output,
  cost: a.cost === null || b.cost === null ? null : a.cost + b.cost,
});
