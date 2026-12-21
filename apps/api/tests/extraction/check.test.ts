import assert from "node:assert/strict";
import { test } from "node:test";
import { checkAnswer } from "../../src/extraction/check.ts";
import type { Answer } from "../../src/types/extraction.ts";

const turn = (position: number, text: string) => ({ position, speaker: "Léa Fontaine", text });
const part = {
  before: [turn(9, "On valide le budget.")],
  turns: [turn(10, "Tu peux l'envoyer quand ?"), turn(11, "Je l'envoie jeudi, au plus tard."), turn(12, "Très bien.")],
};
const context = { title: "Point hebdo", startedAt: new Date("2026-10-05T09:30:00+02:00"), languages: ["fr", "en"], people: ["Léa Fontaine"] };
const action = { turn: 11, text: "Envoyer le questionnaire", owner: "Léa Fontaine", dateWords: "Jeudi au plus tard", dueDate: "2026-10-08" };
const check = (answer: Partial<Answer>) => checkAnswer({ decisions: [], actions: [], ...answer }, part, context);

test("a result gets its quote from the transcript, not from the model", () => {
  assert.deepEqual(check({ actions: [action] }), [
    { kind: "action", turn: 11, text: action.text, owner: action.owner, dueDate: "2026-10-08", quote: "Je l'envoie jeudi, au plus tard." },
  ]);
});

test("a result is removed if its turn does not exist, or is in the part before", () => {
  assert.deepEqual(check({ decisions: [{ turn: 99, text: "Inventée" }, { turn: 9, text: "Valider le budget" }] }), []);
});

test("the same result appears once, and an empty one never", () => {
  assert.equal(check({ actions: [action, { ...action, text: "envoyer le questionnaire " }, { ...action, text: " " }] }).length, 1);
});

test("a date that nobody said, or that is not possible, is removed, and the action stays", () => {
  for (const change of [
    { dateWords: null },
    { dateWords: "vendredi" },
    { dateWords: "" },
    { dueDate: "2026-02-31" },
    { dueDate: "jeudi" },
    { dueDate: "2026-10-04" },
    { dueDate: "2036-10-08" },
    { dueDate: "2026-11-08" }, // not a Thursday: the words say "jeudi"
  ]) {
    assert.deepEqual(check({ actions: [{ ...action, ...change }] }).map(({ dueDate }) => dueDate), [null], JSON.stringify(change));
  }
});

test("a hidden character or a line break does not come back in the text", () => {
  const [found] = check({ actions: [{ ...action, text: " Envoyer\n\u202Ele\u200B  questionnaire\u0000 " }] });
  assert.equal(found?.text, "Envoyer le questionnaire");
});

test("without the names of the speakers, as in m-012, an action has no owner", () => {
  const unnamed = { before: [], turns: part.turns.map((turn) => ({ ...turn, speaker: "Speaker 3" })) };
  const [found] = checkAnswer({ decisions: [], actions: [action] }, unnamed, context);
  assert.deepEqual([found?.text, found?.owner], [action.text, null]);
});
