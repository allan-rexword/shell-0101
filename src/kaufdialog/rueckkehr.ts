import { validCaseId } from "./case-id";
import { kaufRueckkehrHref } from "./kauf-sync";

/** Checkout returns to a closer page on this origin, never a second editor tab. */
export function rueckkehrUrl(
  href = typeof window === "undefined" ? "" : window.location.href,
  aktion?: string,
  caseId?: string,
): string | undefined {
  try {
    const source = new URL(href);
    if (source.username || source.password) return undefined;
    const fall = validCaseId(caseId) ?? validCaseId(source.searchParams.get("sgo_case"));
    return kaufRueckkehrHref(source.origin, aktion, fall);
  } catch { return undefined; }
}
