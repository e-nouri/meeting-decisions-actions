import { ResultKind } from "../generated/prisma/client.ts";
import type { Answer, Found, MeetingContext } from "../types/extraction.ts";
import { checkDate } from "./dates.ts";
import { oneLine } from "./sanitize.ts";
import type { Part } from "./split.ts";

// The model can be wrong. This code keeps only what the transcript can prove.

const MAXIMUM_TEXT = 1_000;
/** A person can give the date just before or just after they accept the action. */
const TURNS_AROUND = 3;

/** Removes a result whose turn is not in this part, a date that nobody said, and an owner that nobody can know. */
export function checkAnswer(answer: Answer, part: Part, context: MeetingContext): Found[] {
  const turns = new Map(part.turns.map((turn) => [turn.position, turn]));
  // An imported recording has "Speaker 1" and "Speaker 2": nobody can know who accepts an action.
  const hasNames = [...part.before, ...part.turns].some(({ speaker }) => context.people.includes(speaker));
  const seen = new Set<string>();
  const found: Found[] = [];

  function add(kind: ResultKind, turn: number, text: string, owner: string | null, dueDate: string | null) {
    const quote = turns.get(turn)?.text;
    const short = oneLine(text).slice(0, MAXIMUM_TEXT);
    const key = JSON.stringify([kind, turn, short.toLowerCase(), owner]);
    if (quote === undefined || !short || seen.has(key)) return;
    seen.add(key);
    found.push({ kind, turn, text: short, owner, dueDate, quote });
  }

  for (const { turn, text } of answer.decisions) add(ResultKind.decision, turn, text, null, null);
  for (const { turn, text, owner, dateWords, dueDate } of answer.actions) {
    const isSaid = dateWords !== null && wasSaid(dateWords, turn, part);
    add(ResultKind.action, turn, text, hasNames ? owner : null, isSaid ? checkDate(dueDate, dateWords, context) : null);
  }
  return found;
}

function wasSaid(words: string, position: number, { before, turns }: Part): boolean {
  const wanted = simplify(words);
  const near = [...before, ...turns].filter((turn) => Math.abs(turn.position - position) <= TURNS_AROUND);
  return wanted !== "" && near.some(({ text }) => ` ${simplify(text)} `.includes(` ${wanted} `));
}

/** Only the letters and the numbers, so a comma or a capital letter changes nothing. */
const simplify = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
