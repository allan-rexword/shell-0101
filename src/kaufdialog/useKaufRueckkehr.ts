import { useEffect, useRef, useState } from "react";
import { useOptionalKaufDialogAdapter, type KaufDialogAdapter } from "./adapter";
import { keys } from "../runtime";
import { parseKaufRueckkehrNotice, subscribeKaufRueckkehr, type KaufRueckkehrNotice } from "./kauf-sync";
import {
  KAUF_VERBUCHUNG_INTERVAL_MS,
  KAUF_VERBUCHUNG_TIMEOUT_MS,
  kaufStandAusRefresh,
  kaufStandGeaendert,
  kaufStandGeladen,
  pollKaufVerbuchung,
  type KaufStand,
} from "./kauf-verbuchung";
import {
  registerKaufVerbuchungQuoteResolved,
  showKaufVerbuchungAbgeschlossen,
  showKaufVerbuchungBooked,
  showKaufVerbuchungLoading,
  showKaufVerbuchungTimeoutHint,
} from "./kauf-verbuchung-toast";
import { kaufStandAusBestand, clearKaufStandSnapshot, resolveKaufRueckkehrBaseline } from "./kauf-stand-snapshot";
import { markPendingAktionResume, readPendingAktion } from "./pending-aktion";
import { evaluateDocumentFlatAngebot } from "./flat-angebot-eval";
import type { DocumentFlatAngebot } from "./flat-angebot";
import { validCaseId } from "./case-id";

export type KaufVerbuchung = "idle" | "pending" | "booked" | "timeout";

const KAUF_RUECKKEHR_NOTICE_MAX_AGE_MS = 10 * 60 * 1000;
const KAUF_VERBUCHUNG_POST_TIMEOUT_MS = 2 * 60 * 1000;
const FLAT_ANGEBOT_POLL_MAX_MS = 3 * 60 * 1000;
const FLAT_FALL_POLL_MAX_MS = 60 * 1000;

function handledNoticeTsKey(): string {
  return `${keys().kaufStorage}:handled-ts`;
}

function readHandledNoticeTs(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.sessionStorage.getItem(handledNoticeTsKey());
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function persistHandledNoticeTs(ts: number): void {
  if (typeof window === "undefined") return;
  try { window.sessionStorage.setItem(handledNoticeTsKey(), String(ts)); } catch { /* Optional storage. */ }
}

function baselineFromAdapter(adapter: KaufDialogAdapter | null): KaufStand {
  return kaufStandAusBestand(adapter?.bestand);
}

/** A return marker is a refresh hint, never proof of payment or permission to start. */
export function useKaufRueckkehr(opts?: { onRueckkehr?: (aktion?: string) => void; showToast?: boolean | undefined }) {
  const adapter = useOptionalKaufDialogAdapter();
  const adapterRef = useRef(adapter);
  adapterRef.current = adapter;
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const urlReturnAktion = useRef<string | undefined>(undefined);
  const needsUrlResume = useRef(false);
  const lastNoticeTs = useRef(readHandledNoticeTs());
  const pendingNoticeTs = useRef<number | undefined>(undefined);
  const pollRef = useRef<AbortController | null>(null);
  const [aktion, setAktion] = useState<string | undefined>(() => readPendingAktion()?.aktion);
  const [verbuchung, setVerbuchung] = useState<KaufVerbuchung>("idle");
  const [flatAngebot, setFlatAngebot] = useState<DocumentFlatAngebot | null>(null);
  useEffect(() => {
    registerKaufVerbuchungQuoteResolved(() => {
      pollRef.current?.abort();
      setVerbuchung((v) => (v === "pending" ? "booked" : v));
    });
    return () => registerKaufVerbuchungQuoteResolved(undefined);
  }, []);
  useEffect(() => {
    const toastOn = () => optsRef.current?.showToast !== false;
    const clearUrlResume = () => {
      needsUrlResume.current = false;
      urlReturnAktion.current = undefined;
    };
    const markNoticeHandled = () => {
      const ts = pendingNoticeTs.current;
      if (ts === undefined) return;
      lastNoticeTs.current = ts;
      persistHandledNoticeTs(ts);
      pendingNoticeTs.current = undefined;
    };
    const nachgebuchtFlatAngebot = (baseline: KaufStand, noticeTs?: number) => {
      const adapterNow = adapterRef.current;
      if (!adapterNow?.flatPopup) return;
      void evaluateDocumentFlatAngebot({ adapter: adapterNow, baseline, noticeTs }).then((angebot) => {
        if (angebot) setFlatAngebot(angebot);
      }).catch(() => { /* Optional popup. */ });
    };
    const booked = (action?: string, ctx?: { baseline: KaufStand; noticeTs?: number | undefined }) => {
      clearUrlResume();
      markNoticeHandled();
      setVerbuchung("booked");
      markPendingAktionResume(action);
      clearKaufStandSnapshot();
      if (toastOn()) showKaufVerbuchungBooked();
      if (ctx) nachgebuchtFlatAngebot(ctx.baseline, ctx.noticeTs ?? pendingNoticeTs.current);
    };
    const bookedNeutral = (action?: string, ctx?: { baseline: KaufStand; noticeTs?: number | undefined }) => {
      clearUrlResume();
      markNoticeHandled();
      setVerbuchung("booked");
      markPendingAktionResume(action);
      clearKaufStandSnapshot();
      if (toastOn()) showKaufVerbuchungAbgeschlossen();
      if (ctx) nachgebuchtFlatAngebot(ctx.baseline, ctx.noticeTs ?? pendingNoticeTs.current);
    };
    /** Gutschrift kann nach der Zahlung noch einige Sekunden dauern: Angebot regelmäßig prüfen, bis es erscheint oder der Auftrag nicht mehr passt. */
    const pollFlatAngebot = (controller: AbortController, baseline: KaufStand, noticeTs?: number) => {
      const adapterNow = adapterRef.current;
      if (!adapterNow?.flatPopup || !readPendingAktion()?.docFlat) return;
      void (async () => {
        const started = Date.now();
        while (!controller.signal.aborted && Date.now() - started < FLAT_ANGEBOT_POLL_MAX_MS) {
          const current = adapterRef.current;
          if (!current || !readPendingAktion()?.docFlat) return;
          try {
            const angebot = await evaluateDocumentFlatAngebot({ adapter: current, baseline, noticeTs, showAlreadyActiveToast: false });
            if (controller.signal.aborted) return;
            if (angebot) { setFlatAngebot(angebot); return; }
          } catch { /* Optional popup. */ }
          await new Promise<void>((resolve) => {
            const timer = window.setTimeout(resolve, KAUF_VERBUCHUNG_INTERVAL_MS);
            controller.signal.addEventListener("abort", () => { window.clearTimeout(timer); resolve(); }, { once: true });
          });
        }
      })();
    };
    const apply = (action?: string, noticeTs?: number) => {
      if (noticeTs !== undefined) {
        if (noticeTs <= lastNoticeTs.current) return;
        if (noticeTs === pendingNoticeTs.current) return;
        pendingNoticeTs.current = noticeTs;
      }
      setAktion(action || readPendingAktion()?.aktion);
      optsRef.current?.onRueckkehr?.(action);
      pollRef.current?.abort();
      const controller = new AbortController();
      pollRef.current = controller;
      const baseline = resolveKaufRueckkehrBaseline(baselineFromAdapter(adapterRef.current), action);
      const bookedCtx = () => ({ baseline, noticeTs: pendingNoticeTs.current });
      pollFlatAngebot(controller, baseline, noticeTs ?? pendingNoticeTs.current);
      setVerbuchung("pending");
      if (toastOn()) showKaufVerbuchungLoading();
      const refresh = () => adapterRef.current?.refreshSession();
      const sleep = (ms: number) => new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, ms);
        controller.signal.addEventListener("abort", () => { window.clearTimeout(timer); resolve(); }, { once: true });
      });
      const readStand = async (): Promise<KaufStand> => {
        try { return kaufStandAusRefresh(await refresh()); } catch { return {}; }
      };
      if (!kaufStandGeladen(baseline)) {
        void (async () => {
          if (!adapterRef.current?.refreshSession) {
            bookedNeutral(action, bookedCtx());
            return;
          }
          const started = Date.now();
          let stand = await readStand();
          while (!kaufStandGeladen(stand) && !controller.signal.aborted && Date.now() - started < KAUF_VERBUCHUNG_TIMEOUT_MS) {
            await sleep(KAUF_VERBUCHUNG_INTERVAL_MS);
            if (controller.signal.aborted) return;
            stand = await readStand();
          }
          if (controller.signal.aborted) return;
          bookedNeutral(action, bookedCtx());
        })();
        return;
      }
      void pollKaufVerbuchung({
        refresh,
        baseline,
        signal: controller.signal,
      }).then(async (result) => {
        if (controller.signal.aborted) return;
        if (result === "booked") {
          booked(action, bookedCtx());
          return;
        }
        if (result === "unknown") {
          bookedNeutral(action, bookedCtx());
          return;
        }
        setVerbuchung("timeout");
        if (toastOn()) showKaufVerbuchungTimeoutHint();
        markNoticeHandled();
        const postTimeoutStarted = Date.now();
        while (!controller.signal.aborted && Date.now() - postTimeoutStarted < KAUF_VERBUCHUNG_POST_TIMEOUT_MS) {
          await sleep(KAUF_VERBUCHUNG_INTERVAL_MS);
          if (controller.signal.aborted) return;
          if (kaufStandGeaendert(baseline, await readStand())) {
            booked(action, bookedCtx());
            return;
          }
        }
      }).catch(() => {
        if (controller.signal.aborted) return;
        bookedNeutral(action, bookedCtx());
      });
    };
    const url = new URL(window.location.href);
    if (url.searchParams.get("sgo_kauf") === "1" && url.pathname !== "/kauf-rueckkehr") {
      const action = url.searchParams.get("sgo_aktion") || readPendingAktion()?.aktion;
      url.searchParams.delete("sgo_kauf");
      url.searchParams.delete("sgo_aktion");
      window.history.replaceState(window.history.state, "", url.href);
      urlReturnAktion.current = action;
      needsUrlResume.current = true;
      apply(action);
    } else if (needsUrlResume.current && urlReturnAktion.current) {
      needsUrlResume.current = false;
      apply(urlReturnAktion.current);
    }
    const onNotice = (notice: KaufRueckkehrNotice) => apply(notice.aktion || readPendingAktion()?.aktion, notice.ts);
    const tryStoredNotice = () => {
      try {
        const raw = window.localStorage.getItem(keys().kaufStorage);
        if (!raw) return;
        const notice = parseKaufRueckkehrNotice(JSON.parse(raw));
        if (!notice) return;
        const age = Date.now() - notice.ts;
        if (age < 0 || age > KAUF_RUECKKEHR_NOTICE_MAX_AGE_MS) return;
        if (notice.ts <= lastNoticeTs.current) return;
        if (notice.ts === pendingNoticeTs.current) return;
        apply(notice.aktion || readPendingAktion()?.aktion, notice.ts);
      } catch {
        /* Unreadable payload is ignored. */
      }
    };
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      tryStoredNotice();
    };
    const onFocus = () => tryStoredNotice();
    window.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);
    const unsubscribe = subscribeKaufRueckkehr(onNotice);
    tryStoredNotice();
    return () => {
      pollRef.current?.abort();
      pendingNoticeTs.current = undefined;
      unsubscribe();
      window.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
  return { aktion, verbuchung, flatAngebot, dismissFlatAngebot: () => setFlatAngebot(null) };
}

/**
 * Popup beim (späteren) Öffnen des Auftrags, aus dem die Document-Flat gekauft wurde: Checkout-Tab geschlossen,
 * Rückkehr-Seite nie erreicht oder Kauf in anderem Fenster. Vorgemerkt wird beim Kaufstart (Pending, localStorage, bis zu 7 Tage);
 * angeboten wird nur, wenn das Guthaben seitdem gestiegen ist und der Auftrag noch nicht aktiviert ist. Startet nie eine Aktion.
 */
export function useDocumentFlatAngebotForCase(caseId?: string | undefined) {
  const adapter = useOptionalKaufDialogAdapter();
  const adapterRef = useRef(adapter);
  adapterRef.current = adapter;
  const [flatAngebot, setFlatAngebot] = useState<DocumentFlatAngebot | null>(null);
  const bereit = Boolean(adapter?.flatPopup);
  useEffect(() => {
    if (!caseId || !bereit) return;
    const pending = readPendingAktion();
    if (!pending?.docFlat) return;
    if (validCaseId(pending.caseId) !== validCaseId(caseId)) return;
    const controller = new AbortController();
    void (async () => {
      const started = Date.now();
      while (!controller.signal.aborted && Date.now() - started < FLAT_FALL_POLL_MAX_MS) {
        const current = adapterRef.current;
        if (!current || !readPendingAktion()?.docFlat) return;
        try {
          const angebot = await evaluateDocumentFlatAngebot({
            adapter: current,
            baseline: kaufStandAusBestand(current.bestand),
            noticeTs: pending.ts,
            showAlreadyActiveToast: false,
          });
          if (controller.signal.aborted) return;
          if (angebot) { setFlatAngebot(angebot); return; }
        } catch { /* Optional. */ }
        await new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, KAUF_VERBUCHUNG_INTERVAL_MS);
          controller.signal.addEventListener("abort", () => { window.clearTimeout(timer); resolve(); }, { once: true });
        });
      }
    })();
    return () => controller.abort();
  }, [bereit, caseId]);
  return { flatAngebot, dismissFlatAngebot: () => setFlatAngebot(null) };
}
