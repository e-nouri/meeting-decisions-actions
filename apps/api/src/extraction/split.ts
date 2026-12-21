import type { TurnText } from "../types/extraction.ts";

/** The model reads "before" only to understand. Its results must come from "turns", so no result is in two parts. */
export type Part = { before: TurnText[]; turns: TurnText[] };

/** About 4,000 tokens of French. The model has 8,192 for the instructions, the text and its answer. */
const MAXIMUM_CHARACTERS = 12_000;
const TURNS_BEFORE = 6;

/** Cuts a long transcript between two turns, never inside one. A short one gives one part. */
export function splitTranscript(turns: TurnText[], maximum = MAXIMUM_CHARACTERS): Part[] {
  const parts: Part[] = [];
  let start = 0;
  let size = 0;
  turns.forEach((turn, index) => {
    const length = turn.speaker.length + turn.text.length;
    if (index > start && size + length > maximum) {
      parts.push(cut(turns, start, index));
      start = index;
      size = 0;
    }
    size += length;
  });
  if (start < turns.length) parts.push(cut(turns, start, turns.length));
  return parts;
}

const cut = (turns: TurnText[], start: number, end: number): Part => ({
  before: turns.slice(Math.max(0, start - TURNS_BEFORE), start),
  turns: turns.slice(start, end),
});
