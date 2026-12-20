// Reads the backup of one published evaluation, as the administration of the community
// catalogue hands it over (pictos-uploader/public/app.js, evaluationBackup).
export const BACKUP_SCHEMA = "pictos-evaluation-backup-1.0";
export const BACKUP_ORIGINS = ["https://librerias.pictos.net", "https://libraries.pictos.net"];

const isScore = (value) => Number.isInteger(value) && value >= 1 && value <= 5;

/** Returns { library, evaluation, rows, records }, or null if the file is something else or is damaged. */
export function readBackup(data, dimensionKeys) {
  const { library, evaluation, rows } = data || {};
  if (data?.schemaVersion !== BACKUP_SCHEMA || !library || !evaluation || !Array.isArray(rows)) return null;
  const { set, pictograms, aacRelations } = evaluation;
  if (!isScore(set?.coherence) || !isScore(set?.grammar) || !Array.isArray(pictograms) || !Array.isArray(aacRelations)) return null;
  if (pictograms.some((item) => !rows[item?.row]?.id || !dimensionKeys.every((key) => isScore(item.scores?.[key])))) return null;
  const records = pictograms.map((item) => ({
    itemId: String(rows[item.row].id),
    guess: typeof item.guess === "string" ? item.guess : "",
    guessSkipped: typeof item.guess !== "string",
    scores: Object.fromEntries(dimensionKeys.map((key) => [key, item.scores[key]])),
    // Evaluations published before 4.5.0 only kept the total time.
    timing: item.timing
      ? Object.fromEntries(Object.entries(item.timing).map(([question, ms]) => [question, { ms }]))
      : Number.isInteger(item.seconds) ? { total: { ms: item.seconds * 1000 } } : null,
    updatedAt: evaluation.updatedAt || null,
  }));
  return { library, evaluation, rows, records };
}
