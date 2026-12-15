import { DEFAULT_STORAGE_KEYS } from "../config";
import { keys } from "../runtime";
import { validCaseId } from "./case-id";

export const KAUF_CHANNEL = DEFAULT_STORAGE_KEYS.kaufChannel;
export const KAUF_STORAGE_KEY = DEFAULT_STORAGE_KEYS.kaufStorage;
export const KAUF_MESSAGE_TYPE = DEFAULT_STORAGE_KEYS.kaufMessageType;

export type KaufRueckkehrNotice = { ts: number; aktion?: string; type?: string };

export function kaufRueckkehrHref(origin: string, aktion?: string, caseId?: string): string | undefined {
  try {
    const url = new URL("/kauf-rueckkehr", origin);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    url.searchParams.set("sgo_kauf", "1");
    if (aktion) url.searchParams.set("sgo_aktion", aktion);
    const sichererFall = validCaseId(caseId);
    if (sichererFall) url.searchParams.set("sgo_case", sichererFall);
    return url.href;
  } catch {
    return undefined;
  }
}

function trustedMessageOrigins(): string[] {
  const out = new Set<string>();
  try {
    if (typeof window !== "undefined") out.add(window.location.origin);
  } catch {
    /* no window */
  }
  return [...out];
}

export function kaufMessageTrusted(origin: string, selfOrigin = typeof window === "undefined" ? "" : window.location.origin): boolean {
  return !!origin && origin === selfOrigin;
}

export function parseKaufRueckkehrNotice(data: unknown): KaufRueckkehrNotice | null {
  if (!data || typeof data !== "object") return null;
  const notice = data as KaufRueckkehrNotice;
  if (notice.type !== keys().kaufMessageType || typeof notice.ts !== "number") return null;
  return notice;
}

export function kaufNoticeFromMessage(origin: string, data: unknown, selfOrigin?: string): KaufRueckkehrNotice | null {
  if (!kaufMessageTrusted(origin, selfOrigin ?? (typeof window === "undefined" ? "" : window.location.origin))) return null;
  return parseKaufRueckkehrNotice(data);
}

export function announceKaufRueckkehr(aktion?: string): KaufRueckkehrNotice {
  const notice: KaufRueckkehrNotice = { ts: Date.now(), type: keys().kaufMessageType, ...(aktion ? { aktion } : {}) };
  try {
    const channel = new BroadcastChannel(keys().kaufChannel);
    channel.postMessage(notice);
    channel.close();
  } catch {
    /* BroadcastChannel is optional; localStorage still wakes other tabs. */
  }
  try {
    window.localStorage.setItem(keys().kaufStorage, JSON.stringify(notice));
  } catch {
    /* Optional storage. */
  }
  const opener = typeof window !== "undefined" ? window.opener : null;
  if (opener) {
    for (const origin of trustedMessageOrigins()) {
      try {
        opener.postMessage(notice, origin);
      } catch {
        /* Cross-window may reject a mismatched origin. */
      }
    }
  }
  return notice;
}

export function subscribeKaufRueckkehr(onNotice: (notice: KaufRueckkehrNotice) => void): () => void {
  let channel: BroadcastChannel | undefined;
  try {
    channel = new BroadcastChannel(keys().kaufChannel);
    channel.onmessage = (event) => {
      const notice = parseKaufRueckkehrNotice(event.data);
      if (notice) onNotice(notice);
    };
  } catch {
    channel = undefined;
  }
  const storage = (event: StorageEvent) => {
    if (event.key !== keys().kaufStorage || !event.newValue) return;
    try {
      const notice = parseKaufRueckkehrNotice(JSON.parse(event.newValue));
      if (notice) onNotice(notice);
    } catch {
      /* Unreadable payload is ignored. */
    }
  };
  const message = (event: MessageEvent) => {
    const notice = kaufNoticeFromMessage(event.origin, event.data);
    if (notice) onNotice(notice);
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", storage);
    window.addEventListener("message", message);
  }
  return () => {
    try { channel?.close(); } catch { /* already closed */ }
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", storage);
      window.removeEventListener("message", message);
    }
  };
}

/** Script-opened checkout tabs can close themselves; otherwise the reader closes the window. */
export function closeCheckoutTab(): boolean {
  try { window.opener?.focus(); } catch { /* Cross-origin opener may be unreadable. */ }
  try { window.close(); } catch { /* Some browsers block close outside window.open. */ }
  return typeof window.closed === "boolean" ? window.closed : false;
}
