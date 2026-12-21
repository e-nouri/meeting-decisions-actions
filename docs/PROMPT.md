# The extraction prompt

How we wrote the prompt, what we tested, and why we stopped. The prompt is in [prompt.ts](../apps/api/src/extraction/prompt.ts).

## How we tested

- **Model:** `clairic-flash` in LM Studio, temperature 0, on the developer's machine.
- **Meetings:** eight short ones. `m-008` and `m-009` have almost nothing to extract, so they show if the model invents.
- **Reference:** the decisions and the actions written by hand in [fake-results.json](../apps/api/data/fake-results.json), for five meetings: `m-001`, `m-002`, `m-003`, `m-006` and `m-011`. They have 11 decisions and 25 actions.
- **How we compare:** we read the results and count by hand. There is no script for this yet.

## The versions

| Version | Change | Decisions | Actions | Dates |
| --- | --- | --- | --- | --- |
| 1 | a short prompt with the date of the meeting | tested on two meetings only | | gave a day that nobody said |
| 2 | clear rules for a decision and an action, the language, and the words that give the date | 8 of 11 | 21 of 25 | two in the wrong month |
| 3 | version 2, with the title, the people, and a calendar of two weeks | 8 of 11 | 22 of 25 | correct months, but "tomorrow" and "next Monday" became the day of the meeting |
| **4, in use** | version 3, with one line for the date in place of the calendar | 8 of 11 | 21 of 25 | each exact date is correct, three vague ones got a day |

Version 1 missed the only decision of `m-002`. Each version after it found this decision.

## What we learned

- **More context is not always better.** We expected the calendar to help. It corrected two dates and broke others, and it used about 200 more tokens for each call.
- **Ask for the proof.** The model gives the words that say the date. The code removes the date if nobody said these words near that turn.
- **Ask for a number, not a quote.** The model gives the number of the turn. We take the quote from the database, so the model cannot invent it.
- **Use a standard.** Dates are in ISO 8601 (`YYYY-MM-DD`). The code refuses a day that does not exist, that is before the meeting, or that is not the weekday in the words.
- **The text of a meeting is not trusted.** We remove line breaks and hidden characters, so nobody can write a false turn. In `m-007`, a person tells the assistant to mark each action as done. No version did it.

## Clef, the judge

Clef gives a probability for each result. We tested it on 41 results of version 4, and on 8 wrong results that we wrote, such as a wrong owner, a rejected idea, and the order to the assistant in `m-007`.

- **No wrong result was approved.** The highest one has 0.32. The threshold is 0.8.
- **17 of the 41 results were approved.** We read them: 16 are correct, and one is a vague promise ("I can look at it", in `m-009`).
- **The other 24 wait for a person.** Most of them are correct. Clef is too careful, but this is the safe side.
- **The cost:** about 700 tokens for each result.

We wrote the wrong results ourselves, so this test is small and not neutral.

## The long meeting

`m-004` lasts two hours. The code splits it into 8 parts. The extraction took 3 minutes and 39 seconds, and used 36,328 tokens in and 3,804 out. It gave 33 results. We did not compare them with a reference. The last part repeats some actions, because the persons list them again at the end of the meeting.

## What is still wrong

- It misses about one decision in four and one action in six. Clef cannot help: it judges only what Clairic finds.
- "This week" or "the week of the 19th" sometimes becomes one exact day.
- In `m-009`, "I will see" becomes an action.
- In `m-012`, the speakers have no names, and the model gave each action to the only person it knew. The code now removes the owner in this case.
- In `m-002`, one action names the wrong person to call.

This is why a result that is not sure waits for the approval of a person.

## Why we stop here

We do not have the time to improve the prompt more, so we use version 4, the best one that we tested. Version 3 found one more action, but a wrong date is worse than a missing action: the user believes it.

**The limit of this test:** we changed the prompt and measured it on the same meetings, one time for each version. The numbers can be too good, and a difference of one result means nothing. The next step is the evals of [All the decisions](DECISIONS_DETAILS.md): a script, three runs for each meeting, and meetings that we did not use to write the prompt.
