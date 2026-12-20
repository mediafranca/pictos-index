import assert from "node:assert/strict";
import test from "node:test";
import { buildContribution, catalogueId, contentKeys, estimateMinutes } from "../web/publishing.js";

const KEYS = [
  "b34de188caf5dbb03410da30acac59a25492eae1a2586024a873646b3710dd77",
  "ecde81d14c3cb52bcac0683ed3268dfb5eed5173b88e978d08b9cb1847dc8a8a",
  "8ffd69803866709174c5ecce41123d5301deabe1aed0b67d550a6e135e2d7542",
];

test("only addresses of the catalogue can be published to", () => {
  const id = "5195a4db-4016-432b-a967-d7243160899e";
  assert.equal(catalogueId(new URL(`https://libraries.pictos.net/files/${id}.json`)), id);
  for (const url of [`https://example.com/files/${id}.json`, `https://librerias.pictos.net/biblioteca/${id}`]) assert.equal(catalogueId(new URL(url)), null);
  assert.equal(catalogueId(null), null);
});

test("the estimate counts between 1:45 and 2 minutes per pictogram", () => {
  assert.deepEqual([0, 1, 8].map(estimateMinutes), [{ shortest: 0, longest: 0 }, { shortest: 2, longest: 2 }, { shortest: 14, longest: 16 }]);
});

// The same values are asserted by the catalogue: if one side changes, published evaluations stop matching.
test("content keys follow the phrase and the image that is shown", async () => {
  const { pictograms, set } = await contentKeys([{ UTTERANCE: "Agua", bitmap: "x", rawSvg: "y" }, { UTTERANCE: "Pan", rawSvg: "y" }]);
  assert.deepEqual([...pictograms, set], KEYS);
});

test("a contribution carries finished answers only, without anything that identifies the person", async () => {
  const contribution = buildContribution({
    library: "id", keys: { pictograms: ["a", "b"], set: "s" }, aacRelations: ["persona_usuaria"], instrumentVersion: "4.4.0", locale: "es-419",
    setScores: { coherence: 4, grammar: 3 },
    records: [{ index: 1, itemId: "row-2", guess: " pan ", guessSkipped: false, scores: { clarity: 4 }, timing: { guess: { ms: 1400 }, clarity: { ms: 2100 } } }],
  });
  assert.deepEqual(contribution.pictograms, [{ key: "b", guess: "pan", seconds: 4, timing: { guess: 1400, clarity: 2100 }, scores: { clarity: 4 } }]);
  assert.deepEqual(contribution.set, { key: "s", coherence: 4, grammar: 3 });
});
