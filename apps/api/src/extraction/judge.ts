import { ResultKind } from "../generated/prisma/client.ts";
import type { Models } from "../models/client.ts";
import type { Found, MeetingContext, TurnText } from "../types/extraction.ts";
import { QuestionType, type Tokens } from "../types/models.ts";
import { toText } from "./prompt.ts";
import { oneLine } from "./sanitize.ts";
import type { Part } from "./split.ts";

/** LM Studio refuses a call to Clef above 512 tokens, with the questions and the names of the people. */
const MAXIMUM_CHARACTERS = 700;
const NOBODY = "nobody";

/**
 * Clef judges one result of Clairic. The confidence is its weakest answer:
 * an action that is sure, with an owner that is not, is not sure.
 */
export async function judgeResult(
  models: Models,
  found: Found,
  part: Part,
  { people }: MeetingContext,
): Promise<{ confidence: number; tokens: Tokens }> {
  const state = `${toText(passageAround(found.turn, part))}\n\nResult: ${oneLine(found.text)}`;

  if (found.kind === ResultKind.decision) {
    const { answers, tokens } = await models.judge({
      state,
      questions: {
        isTrue: {
          type: QuestionType.YesNo,
          instructions: `Near turn ${found.turn}, does the meeting settle the choice in "Result"? No for an idea, a wish, an open question, or a task for one person.`,
        },
      },
    });
    return { confidence: answers.isTrue.probability, tokens };
  }

  const { answers: task, tokens } = await models.judge({
    state,
    questions: {
      isTrue: {
        type: QuestionType.YesNo,
        instructions: `Near turn ${found.turn}, does a person clearly accept or receive the task in "Result"? No for a vague promise such as "I will see", a wish, or a task that is done.`,
      },
    },
  });
  if (found.owner === null) return { confidence: task.isTrue.probability, tokens };

  // A second call, because the two questions together do not fit.
  const names = Object.fromEntries(people.map((name, index): [string, string] => [`person${index + 1}`, oneLine(name)]));
  const { answers: who, tokens: more } = await models.judge({
    state,
    questions: {
      owner: {
        type: QuestionType.Choice,
        instructions: `Who must do the task in "Result"?`,
        criteria: { ...names, [NOBODY]: "It is not clear" },
      },
    },
  });
  const probabilities: Record<string, number> = who.owner.probabilities ?? {};
  const owner = probabilities[`person${people.indexOf(found.owner) + 1}`] ?? 0;
  return {
    confidence: Math.min(task.isTrue.probability, owner),
    tokens: { input: tokens.input + more.input, output: tokens.output + more.output },
  };
}

/** The turn, then the turns next to it, one before and one after, as long as they fit. */
function passageAround(position: number, { before, turns }: Part): TurnText[] {
  const all = [...before, ...turns];
  const center = all.findIndex((turn) => turn.position === position);
  const chosen = all.slice(center, center + 1).map((turn) => ({ ...turn, text: turn.text.slice(0, MAXIMUM_CHARACTERS) }));
  let left = MAXIMUM_CHARACTERS - toText(chosen).length;
  let [previous, next] = [center - 1, center + 1];
  while (true) {
    const earlier = all[previous];
    if (earlier && toText([earlier]).length <= left) {
      chosen.unshift(earlier);
      left -= toText([earlier]).length;
      previous -= 1;
    } else previous = -1;
    const later = all[next];
    if (later && toText([later]).length <= left) {
      chosen.push(later);
      left -= toText([later]).length;
      next += 1;
    } else next = all.length;
    if (previous < 0 && next >= all.length) return chosen;
  }
}
