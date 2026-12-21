import { z } from "zod";
import { ResultKind } from "../generated/prisma/client.ts";

/** One turn of the transcript, as the model reads it. */
export type TurnText = { position: number; speaker: string; text: string };

/** What the model needs to know about the meeting. The people are the only possible owners of an action. */
export type MeetingContext = { title: string; startedAt: Date; languages: string[]; people: string[] };

/** The answer of the model. It gives the number of a turn, not a quote: we take the quote from the database. */
export function answerSchema(people: string[]) {
  return z.object({
    decisions: z.array(z.object({ turn: z.int(), text: z.string() })),
    actions: z.array(
      z.object({
        turn: z.int(),
        text: z.string(),
        owner: z.enum(people).nullable(),
        /** The words that give the date. The code checks that somebody said them. */
        dateWords: z.string().nullable(),
        /** Only a string here: one wrong date must not lose the whole answer. The code checks it. */
        dueDate: z.string().nullable(),
      }),
    ),
  });
}
export type Answer = z.infer<ReturnType<typeof answerSchema>>;

/** A result that passed the checks of the code. */
export const Found = z.strictObject({
  kind: z.enum(ResultKind),
  turn: z.int(),
  text: z.string(),
  owner: z.string().nullable(),
  dueDate: z.iso.date().nullable(),
  quote: z.string(),
});
export type Found = z.infer<typeof Found>;

/** The same, after Clef. The worker saves it for each part, so a retry does not pay for it again. */
export const Judged = Found.extend({
  /** Null when Clef did not answer. */
  confidence: z.number().min(0).max(1).nullable(),
});
export type Judged = z.infer<typeof Judged>;
