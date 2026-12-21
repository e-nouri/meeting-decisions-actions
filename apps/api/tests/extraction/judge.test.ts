import assert from "node:assert/strict";
import { test } from "node:test";
import { judgeResult } from "../../src/extraction/judge.ts";
import type { Models } from "../../src/models/client.ts";
import type { Found } from "../../src/types/extraction.ts";

const people = ["Hugo Lemaire", "Léa Fontaine"];
const context = { title: "Point hebdo", startedAt: new Date("2026-10-05T09:30:00+02:00"), languages: ["fr"], people };
const turns = Array.from({ length: 40 }, (_, position) => ({ position, speaker: "Léa Fontaine", text: "Je rappelle Paul. ".repeat(10) }));
const action: Found = { kind: "action", turn: 20, text: "Rappeler Paul", owner: "Léa Fontaine", dueDate: null, quote: "" };

/** Clef is sure of the task, and gives 0.3 to Léa. */
function fakeClef() {
  const states: string[] = [];
  const judge = async ({ state }: { state: string }) => {
    states.push(state);
    const answers = { isTrue: { probability: 0.9 }, owner: { probabilities: { person1: 0.6, person2: 0.3, nobody: 0.1 } } };
    return { answers, tokens: { input: 10, output: 0, cost: 0.5 } };
  };
  return { models: { judge } as unknown as Models, states };
}

test("the confidence of an action is its weakest answer: the task or the owner", async () => {
  const judged = await judgeResult(fakeClef().models, action, { before: [], turns }, context);
  assert.deepEqual(judged, { confidence: 0.3, tokens: { input: 20, output: 0, cost: 1 } });
});

test("a decision, or an action without an owner, needs one call", async () => {
  for (const found of [{ ...action, kind: "decision" as const, owner: null }, { ...action, owner: null }]) {
    const { models, states } = fakeClef();
    assert.equal((await judgeResult(models, found, { before: [], turns }, context)).confidence, 0.9);
    assert.equal(states.length, 1);
  }
});

test("the passage has the turn and stays small, also when one turn is very long", async () => {
  const long = turns.map((turn) => (turn.position === 20 ? { ...turn, text: "x".repeat(5_000) } : turn));
  for (const list of [turns, long]) {
    const { models, states } = fakeClef();
    await judgeResult(models, action, { before: [], turns: list }, context);
    assert.match(states[0]!, /^\[20\] Léa/m);
    assert(states[0]!.length < 800);
  }
});
