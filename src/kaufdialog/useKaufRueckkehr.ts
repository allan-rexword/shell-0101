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

export type KaufVerbuchung = "idle" | "pending" | "booked" | "timeout";

const KAUF_RUECKKEHR_NOTICE_MAX_AGE_MS = 10 * 60 * 1000;
const KAUF_VERBUCHUNG_POST_TIMEOUT_MS = 2 * 60 * 1000;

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
    const booked = (action?: string) => {
      clearUrlResume();
      markNoticeHandled();
      setVerbuchung("booked");
      markPendingAktionResume(action);
      clearKaufStandSnapshot();
      if (toastOn()) showKaufVerbuchungBooked();
    };
    const bookedNeutral = (action?: string) => {
      clearUrlResume();
      markNoticeHandled();
      setVerbuchung("booked");
      markPendingAktionResume(action);
      clearKaufStandSnapshot();
      if (toastOn()) showKaufVerbuchungAbgeschlossen();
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
            bookedNeutral(action);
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
          bookedNeutral(action);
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
          booked(action);
          return;
        }
        if (result === "unknown") {
          bookedNeutral(action);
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
            booked(action);
            return;
          }
        }
      }).catch(() => {
        if (controller.signal.aborted) return;
        bookedNeutral(action);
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
  return { aktion, verbuchung };
}
