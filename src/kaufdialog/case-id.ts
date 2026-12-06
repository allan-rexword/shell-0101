/** Auftrags-IDs in Rückkehr-URLs: alphanumerisch plus _ und -, max. 64 Zeichen. */

export const CASE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function validCaseId(caseId?: string | null): string | undefined {
  const trimmed = typeof caseId === "string" ? caseId.trim() : "";
  if (!trimmed || !CASE_ID_PATTERN.test(trimmed)) return undefined;
  return trimmed;
}