import assert from "node:assert/strict";
import test from "node:test";
import { BACKUP_SCHEMA, readBackup } from "../web/backup.js";

const keys = ["clarity", "recognizability"];
const backup = (changes = {}) => ({
  schemaVersion: BACKUP_SCHEMA, library: { name: "Aula" }, rows: [{ id: "a" }, { id: "b" }],
  evaluation: {
    aacRelations: ["persona_usuaria"], updatedAt: "2026-12-19T12:00:00Z", set: { coherence: 4, grammar: 3 },
    pictograms: [
      { row: 1, guess: "pan", seconds: 90, scores: { clarity: 5, recognizability: 4 } },
      { row: 0, guess: null, seconds: 8, timing: { guess: 1200 }, scores: { clarity: 1, recognizability: 2 } },
    ], ...changes,
  },
});

test("a backup gives back every answer", () => {
  const [pan, skipped] = readBackup(backup(), keys).records;
  assert.deepEqual([pan.itemId, pan.guess, pan.guessSkipped, pan.scores, pan.timing], ["b", "pan", false, { clarity: 5, recognizability: 4 }, { total: { ms: 90000 } }]);
  assert.deepEqual([skipped.itemId, skipped.guessSkipped, skipped.timing], ["a", true, { guess: { ms: 1200 } }]);
});

test("other files and damaged backups are refused", () => {
  for (const data of [null, {}, { rows: [] }, backup({ set: {} }), backup({ pictograms: [{ row: 9, scores: { clarity: 1, recognizability: 1 } }] }), backup({ pictograms: [{ row: 0, scores: { clarity: 6, recognizability: 1 } }] })]) {
    assert.equal(readBackup(data, keys), null);
  }
});
