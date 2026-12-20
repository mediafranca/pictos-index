// Publishes an individual evaluation next to the library it is about, in the community
// catalogue (pictos-uploader/specs/evaluations.allium). Nothing is sent before the person accepts.
export const CATALOGUE = "https://librerias.pictos.net";
export const PUBLISHING_CONSENT = "evaluacion-v1";
const API = `${CATALOGUE}/api/evaluations`;
const MAX_GUESS = 1000;

/** The id of a library loaded from the catalogue, or null for any other origin. */
export function catalogueId(url) {
  if (!url || !["https://librerias.pictos.net", "https://libraries.pictos.net"].includes(url.origin)) return null;
  return /^\/files\/([a-f0-9-]{36})\.json$/.exec(url.pathname)?.[1] || null;
}

async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** One key per row: the phrase and the image. The catalogue computes the same (functions/evaluations.js). */
export async function contentKeys(rows) {
  const pictograms = await Promise.all(rows.map((row) => sha256(JSON.stringify([
    row.UTTERANCE ?? "", row.bitmap || row.structuredSvg || row.rawSvg || "",
  ]))));
  return { pictograms, set: await sha256(pictograms.join("\n")) };
}

/** The secret that lets this browser, and nobody else, change or withdraw the evaluation. */
export function createWithdrawalKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** `records`: finished pictograms only, as { index, guess, guessSkipped, scores, timing }. */
export function buildContribution({ library, keys, aacRelations, instrumentVersion, locale, setScores, records }) {
  const pictograms = new Map();
  records.forEach((record) => {
    const times = Object.values(record.timing || {}).map((entry) => entry.ms);
    const key = keys.pictograms[record.index];
    pictograms.set(key, {
      key,
      guess: record.guessSkipped ? null : record.guess.trim().slice(0, MAX_GUESS),
      seconds: times.length ? Math.min(86400, Math.round(times.reduce((sum, ms) => sum + ms, 0) / 1000)) : null,
      timing: Object.fromEntries(Object.entries(record.timing || {}).map(([question, entry]) => [question, Math.min(86400000, entry.ms)])),
      scores: record.scores,
    });
  });
  return {
    library, consent: PUBLISHING_CONSENT, aacRelations, instrumentVersion, locale,
    set: { key: keys.set, ...setScores },
    pictograms: [...pictograms.values()],
  };
}

async function call(options, key) {
  const response = await fetch(API, { ...options, credentials: "omit", headers: { "Content-Type": "application/json", "X-Evaluation-Key": key } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(`HTTP ${response.status}`), { reason: response.status === 429 ? "quota" : response.status < 500 ? "rejected" : "network" });
  return data;
}
export const sendContribution = (contribution, key) => call({ method: "POST", body: JSON.stringify(contribution) }, key);
export const withdrawContribution = (key) => call({ method: "DELETE" }, key);

/** Whole minutes for the pictograms still to do, between 1 min 45 s and 2 min each. */
export function estimateMinutes(count) {
  return { shortest: Math.ceil(count * 105 / 60), longest: count * 2 };
}
