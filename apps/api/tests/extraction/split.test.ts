import assert from "node:assert/strict";
import { test } from "node:test";
import { splitTranscript } from "../../src/extraction/split.ts";

const turns = Array.from({ length: 100 }, (_, position) => ({ position, speaker: "Léa", text: "x".repeat(97) }));

test("a short transcript gives one part", () => {
  assert.deepEqual(splitTranscript(turns.slice(0, 3)), [{ before: [], turns: turns.slice(0, 3) }]);
  assert.deepEqual(splitTranscript([]), []);
});

test("a long transcript gives parts that have each turn once, in order", () => {
  const parts = splitTranscript(turns, 1_000);
  assert.equal(parts.length, 10);
  assert.deepEqual(parts.flatMap((part) => part.turns), turns);
  assert.deepEqual(parts[1]?.before.map(({ position }) => position), [4, 5, 6, 7, 8, 9]);
});

test("a turn that is too long stays whole, in its own part", () => {
  const long = { position: 1, speaker: "Léa", text: "x".repeat(5_000) };
  const parts = splitTranscript([turns[0]!, long, turns[2]!], 1_000);
  assert.deepEqual(parts.map((part) => part.turns.length), [1, 1, 1]);
});
