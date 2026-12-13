import type { FahrplanDokument, FahrplanEtappe, FahrplanSchritt, FahrplanStatus } from "./types";

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && /^\d+$/.test(v) ? Number(v) : 0);

function rec(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
}

function schritt(raw: unknown): FahrplanSchritt | null {
  const s = rec(raw);
  if (!s) return null;
  const id = str(s["id"]);
  const label = str(s["label"]);
  if (!id || !label) return null;
  const linkRaw = rec(s["link"]);
  const etappe = str(s["etappe"]) || str(s["phase"]);
  const cta = str(s["cta"]);
  const hint = str(s["hint"]);
  const out: FahrplanSchritt = {
    id,
    label,
    status: (str(s["status"]) || "offen") as FahrplanStatus,
    optional: s["optional"] === true,
    coming_soon: s["coming_soon"] === true,
  };
  if (etappe) out.etappe = etappe;
  if (cta) out.cta = cta;
  if (hint) out.hint = hint;
  const hintCode = str(s["hint_code"]);
  if (hintCode) out.hint_code = hintCode;
  const hintParams = rec(s["hint_params"]);
  if (hintCode && hintParams) out.hint_params = hintParams;
  if (linkRaw) out.link = linkRaw;
  return out;
}

function etappe(raw: unknown): FahrplanEtappe | null {
  const e = rec(raw);
  if (!e) return null;
  const id = str(e["id"]);
  const label = str(e["label"]);
  const steps = Array.isArray(e["steps"]) ? e["steps"].map(schritt).filter((s): s is FahrplanSchritt => !!s) : [];
  if (!id && !steps.length) return null;
  const progressRaw = rec(e["progress"]);
  const out: FahrplanEtappe = {
    id: id || "etappe",
    label: label || id || "Etappe",
    status: (str(e["status"]) || "offen") as FahrplanStatus,
    steps,
  };
  if (progressRaw) out.progress = { done: num(progressRaw["done"]), total: num(progressRaw["total"]) };
  return out;
}

export function parseFahrplan(raw: unknown, fallbackOrderId = ""): FahrplanDokument | null {
  const d = rec(raw);
  if (!d) return null;
  const nested = rec(d["prozess"]) ?? d;
  const order_id = str(nested["order_id"]) || str(d["order_id"]) || fallbackOrderId;
  const etappenRaw = nested["etappen"] ?? nested["phases"];
  const etappen = Array.isArray(etappenRaw)
    ? etappenRaw.map(etappe).filter((e): e is FahrplanEtappe => !!e)
    : [];
  if (!order_id && !etappen.length) return null;
  const next_step = schritt(nested["next_step"] ?? nested["next"]);
  const title = str(nested["title"]);
  const ziel = str(nested["ziel"]);
  const current = str(nested["current_etappe"]) || str(nested["current_phase"]);
  const out: FahrplanDokument = { order_id, etappen };
  if (title) out.title = title;
  if (ziel) out.ziel = ziel;
  else out.ziel = null;
  if (current) out.current_etappe = current;
  if (next_step) out.next_step = next_step;
  return out;
}

const STATUS_TEXT = {
  de: { erledigt: "erledigt", laeuft: "läuft", uebersprungen: "übersprungen", veraltet: "veraltet", demnaechst: "demnächst", nicht_verfuegbar: "nicht verfügbar", optional: "optional", offen: "offen" },
  en: { erledigt: "done", laeuft: "in progress", uebersprungen: "skipped", veraltet: "outdated", demnaechst: "coming soon", nicht_verfuegbar: "not available", optional: "optional", offen: "open" },
  fr: { erledigt: "terminé", laeuft: "en cours", uebersprungen: "ignoré", veraltet: "obsolète", demnaechst: "bientôt", nicht_verfuegbar: "indisponible", optional: "facultatif", offen: "ouvert" },
  es: { erledigt: "completado", laeuft: "en curso", uebersprungen: "omitido", veraltet: "obsoleto", demnaechst: "próximamente", nicht_verfuegbar: "no disponible", optional: "opcional", offen: "abierto" },
  it: { erledigt: "completato", laeuft: "in corso", uebersprungen: "saltato", veraltet: "obsoleto", demnaechst: "prossimamente", nicht_verfuegbar: "non disponibile", optional: "facoltativo", offen: "aperto" },
  nl: { erledigt: "voltooid", laeuft: "bezig", uebersprungen: "overgeslagen", veraltet: "verouderd", demnaechst: "binnenkort", nicht_verfuegbar: "niet beschikbaar", optional: "optioneel", offen: "open" },
  pt: { erledigt: "concluído", laeuft: "em curso", uebersprungen: "ignorado", veraltet: "obsoleto", demnaechst: "em breve", nicht_verfuegbar: "indisponível", optional: "opcional", offen: "aberto" },
} as const;

export function statusLabel(status: FahrplanStatus, sprache: "de" | "en" | "fr" | "es" | "it" | "nl" | "pt" = "de"): string {
  const table: Record<string, string> = STATUS_TEXT[sprache] ?? STATUS_TEXT.de;
  return table[status] ?? table["offen"] ?? "offen";
}
