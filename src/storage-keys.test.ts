import { afterEach, expect, test } from "vitest";
import { DEFAULT_STORAGE_KEYS, resolveShellConfig } from "./config";
import { setResolvedShellConfig } from "./runtime";
import { testShellConfig } from "./test/fixture-apps";
import {
  announceKaufRueckkehr,
  KAUF_CHANNEL,
  KAUF_MESSAGE_TYPE,
  KAUF_STORAGE_KEY,
  parseKaufRueckkehrNotice,
  subscribeKaufRueckkehr,
} from "./kaufdialog/kauf-sync";
import {
  KAUF_STAND_SNAPSHOT_KEY,
  readKaufStandSnapshot,
  writeKaufStandSnapshot,
} from "./kaufdialog/kauf-stand-snapshot";
import { PENDING_AKTION_KEY, readPendingAktion, writePendingAktion } from "./kaufdialog/pending-aktion";
import { uiSprache } from "./hauptmenue/konto-stand";
import { STORAGE_KEY, oeffneConsentEinstellungen, speichereConsent } from "./consent/storage";
import { isMatomoTestEnabled, MATOMO_TEST_STORAGE_KEY, rememberMatomoTestQuery } from "./consent/matomo";
import * as pkg from "./index";

const HOST_KEYS = {
  ...DEFAULT_STORAGE_KEYS,
  lang: "host:lang",
  consent: "host:consent",
  consentEvent: "host:consent-change",
  consentOpenEvent: "host:consent-open",
  consentMessageType: "host:consent",
  consentQuery: "host_consent",
  consentMigrated: "host:consent-cmplz-migrated",
  matomoOptout: "host:matomo-optout",
  matomoOptoutEvent: "host:matomo-optout-change",
  matomoTest: "host:matomo-test",
  matomoTestQuery: "host_matomo_test",
  kaufChannel: "host:kauf",
  kaufStorage: "host:kauf-rueckkehr",
  kaufMessageType: "host:kauf-rueckkehr",
  kaufStand: "host:kauf-stand",
  pendingAktion: "host:pending-aktion",
  simZeichen: "host:sim_zeichen",
  simKauf: "host:sim_kauf",
};

function applyHostConfig() {
  setResolvedShellConfig(resolveShellConfig(testShellConfig({ storageKeys: HOST_KEYS })));
}

afterEach(() => {
  setResolvedShellConfig(null);
});

test("exported key constants stay the package defaults when a host overrides storageKeys", () => {
  applyHostConfig();
  expect(KAUF_CHANNEL).toBe(DEFAULT_STORAGE_KEYS.kaufChannel);
  expect(KAUF_STORAGE_KEY).toBe(DEFAULT_STORAGE_KEYS.kaufStorage);
  expect(KAUF_MESSAGE_TYPE).toBe(DEFAULT_STORAGE_KEYS.kaufMessageType);
  expect(KAUF_STAND_SNAPSHOT_KEY).toBe(DEFAULT_STORAGE_KEYS.kaufStand);
  expect(PENDING_AKTION_KEY).toBe(DEFAULT_STORAGE_KEYS.pendingAktion);
  expect(STORAGE_KEY).toBe(DEFAULT_STORAGE_KEYS.consent);
  expect(MATOMO_TEST_STORAGE_KEY).toBe(DEFAULT_STORAGE_KEYS.matomoTest);
});

test("Kaufdialog announce/subscribe/snapshot/pending read every key from config.storageKeys", () => {
  applyHostConfig();
  const store = new Map<string, string>();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  const win = Object.assign(new EventTarget(), {
    opener: null,
    location: { origin: "https://editor.example", href: "https://editor.example/" },
    localStorage: {
      setItem: (k: string, v: string) => store.set(k, v),
      getItem: (k: string) => store.get(k) ?? null,
      removeItem: (k: string) => store.delete(k),
    },
    sessionStorage: {
      setItem: (k: string, v: string) => store.set(`s:${k}`, v),
      getItem: (k: string) => store.get(`s:${k}`) ?? null,
      removeItem: (k: string) => store.delete(`s:${k}`),
    },
  });
  Object.defineProperty(globalThis, "window", { configurable: true, value: win });
  class FakeChannel {
    static last: FakeChannel | undefined;
    name: string;
    data: unknown;
    onmessage: ((event: { data: unknown }) => void) | null = null;
    constructor(name: string) {
      this.name = name;
      FakeChannel.last = this;
    }
    postMessage(data: unknown) {
      this.data = data;
    }
    close() {}
  }
  globalThis.BroadcastChannel = FakeChannel as unknown as typeof BroadcastChannel;
  try {
    const notice = announceKaufRueckkehr("agent");
    expect(notice.type).toBe(HOST_KEYS.kaufMessageType);
    expect(store.has(KAUF_STORAGE_KEY)).toBe(false);
    expect(JSON.parse(store.get(HOST_KEYS.kaufStorage)!)).toEqual(notice);
    expect(FakeChannel.last?.name).toBe(HOST_KEYS.kaufChannel);
    expect(parseKaufRueckkehrNotice({ type: KAUF_MESSAGE_TYPE, ts: 1 })).toBeNull();
    expect(parseKaufRueckkehrNotice({ type: HOST_KEYS.kaufMessageType, ts: 1 })).toEqual({
      type: HOST_KEYS.kaufMessageType,
      ts: 1,
    });

    const heard: unknown[] = [];
    const stop = subscribeKaufRueckkehr((n) => heard.push(n));
    FakeChannel.last?.onmessage?.({ data: notice });
    expect(heard).toEqual([notice]);
    window.dispatchEvent(
      new StorageEvent("storage", { key: HOST_KEYS.kaufStorage, newValue: JSON.stringify({ type: HOST_KEYS.kaufMessageType, ts: 9 }) }),
    );
    expect(heard.at(-1)).toEqual({ type: HOST_KEYS.kaufMessageType, ts: 9 });
    stop();

    writeKaufStandSnapshot({ aktion: "style", stand: { zeichen: 4 } });
    expect(store.has(KAUF_STAND_SNAPSHOT_KEY)).toBe(false);
    expect(readKaufStandSnapshot("style")?.stand.zeichen).toBe(4);

    writePendingAktion({ aktion: "fn-correct", caseId: "1" });
    expect(store.has(PENDING_AKTION_KEY)).toBe(false);
    expect(store.has(`s:${PENDING_AKTION_KEY}`)).toBe(false);
    expect(readPendingAktion()?.aktion).toBe("fn-correct");
    expect(JSON.parse(store.get(HOST_KEYS.pendingAktion)!).aktion).toBe("fn-correct");
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else delete (globalThis as { window?: unknown }).window;
    delete (globalThis as { BroadcastChannel?: unknown }).BroadcastChannel;
  }
});

test("uiSprache and consent/matomo storage use config.storageKeys, not the default constants", () => {
  applyHostConfig();
  const local = new Map<string, string>([
    [DEFAULT_STORAGE_KEYS.lang, "fr"],
    [HOST_KEYS.lang, "en"],
  ]);
  const session = new Map<string, string>();
  let opened = false;
  const win = Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (k: string) => local.get(k) ?? null,
      setItem: (k: string, v: string) => local.set(k, v),
      removeItem: (k: string) => local.delete(k),
    },
    sessionStorage: {
      getItem: (k: string) => session.get(k) ?? null,
      setItem: (k: string, v: string) => session.set(k, v),
      removeItem: (k: string) => session.delete(k),
    },
    location: {
      hostname: "app.example",
      protocol: "https:",
      origin: "https://app.example",
      href: `https://app.example/?${HOST_KEYS.matomoTestQuery}=1`,
      search: `?${HOST_KEYS.matomoTestQuery}=1`,
    },
    parent: null,
    opener: null,
  });
  win.addEventListener(HOST_KEYS.consentOpenEvent, () => {
    opened = true;
  });
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: win });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { cookie: "" },
  });
  try {
    expect(uiSprache()).toBe("en");
    speichereConsent({ statistik: true, marketing: false });
    expect(local.has(STORAGE_KEY)).toBe(false);
    expect(JSON.parse(local.get(HOST_KEYS.consent)!).statistik).toBe(true);
    rememberMatomoTestQuery();
    expect(session.get(MATOMO_TEST_STORAGE_KEY)).toBeUndefined();
    expect(session.get(HOST_KEYS.matomoTest)).toBe("1");
    expect(isMatomoTestEnabled()).toBe(true);
    oeffneConsentEinstellungen();
    expect(opened).toBe(true);
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else delete (globalThis as { window?: unknown }).window;
  }
});

test("package entry exports the host-pilot runtime API", () => {
  const names = [
    "KaufBestandProvider",
    "KaufDialogProvider",
    "createKaufDialogAdapter",
    "documentFlatInput",
    "normalizeDocumentFlatStatus",
    "readDocumentFlatKonto",
    "useFallDocumentFlat",
    "useFallDocumentFlatStatus",
    "useKaufBestandActions",
    "useKaufDialogAdapter",
    "announceKaufRueckkehr",
    "closeCheckoutTab",
    "kaufRueckkehrHref",
    "rueckkehrUrl",
    "subscribeKaufRueckkehr",
    "KAUF_CHANNEL",
    "KAUF_MESSAGE_TYPE",
    "KAUF_STORAGE_KEY",
    "CONSENT_BANNER_CLASS",
    "CONSENT_DISMISS_HOLD_MS",
    "CONSENT_EVENT",
    "CONSENT_OPEN_EVENT",
    "LEGACY_CONSENT_COOKIE",
    "LEGACY_CONSENT_KEY",
    "STORAGE_KEY",
    "privacySignal",
    "trackEvent",
    "trackFunnel",
    "trackFunnelOnce",
    "trackPage",
    "trackProdukteOnce",
    "withConsentQuery",
  ] as const;
  for (const name of names) {
    expect(pkg[name], name).toBeDefined();
  }
});
