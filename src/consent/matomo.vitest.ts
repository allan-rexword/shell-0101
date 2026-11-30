import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveShellConfig } from "../config";
import { setResolvedShellConfig } from "../runtime";
import { testShellConfig } from "../test/fixture-apps";
import {
  loadMatomo,
  MATOMO_TEST_STORAGE_KEY,
  onConsentMessage,
  resetTrackingForTests,
  resolveMatomoEndpoints,
  trackFunnel,
} from "./matomo";
import { STORAGE_KEY } from "./storage";

function storage(seed: Record<string, string> = {}) {
  const values = new Map(Object.entries(seed));
  return {
    get length() {
      return values.size;
    },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}

type TestLocation = {
  hostname: string;
  protocol: string;
  origin: string;
  href: string;
  search: string;
};

function locationFor(hostname: string, search = ""): TestLocation {
  const origin = hostname === "localhost" ? `http://${hostname}` : `https://${hostname}`;
  const query = search.startsWith("?") ? search : search ? `?${search}` : "";
  return {
    hostname,
    protocol: hostname === "localhost" ? "http:" : "https:",
    origin,
    href: `${origin}/${query}`,
    search: query,
  };
}

function stubLocation(hostname: string, search = "") {
  Object.assign((window as unknown as { location: TestLocation }).location, locationFor(hostname, search));
}

function clearPaq() {
  delete (window as unknown as { _paq?: unknown[][] })._paq;
}

const tracker = {
  site_id: 4,
  script_url: "https://stats.example/matomo.js",
  tracker_url: "https://stats.example/matomo.php",
};

function enableTracking() {
  setResolvedShellConfig(resolveShellConfig(testShellConfig({ consent: { enabled: true, matomoUrl: "https://stats.example", matomoSiteId: 4 } })));
}

describe("matomo", () => {
  beforeEach(() => {
    const win = Object.assign(new EventTarget(), {
      localStorage: storage(),
      sessionStorage: storage(),
      location: locationFor("app.example"),
      _paq: undefined as unknown[] | undefined,
    });
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", {
      cookie: "",
      head: { appendChild: vi.fn() },
      querySelector: () => null,
      createElement: () => ({ async: false, src: "" }),
    });
    vi.stubGlobal("navigator", { doNotTrack: "0" });
    setResolvedShellConfig(resolveShellConfig(testShellConfig({ consent: { enabled: false } })));
  });
  afterEach(() => {
    resetTrackingForTests();
    vi.unstubAllGlobals();
    setResolvedShellConfig(null);
  });

  it("needs host tracker URLs", () => {
    expect(resolveMatomoEndpoints()).toEqual({ script: "", tracker: "", site: "" });
    expect(resolveMatomoEndpoints({ site_id: 4, url: "https://stats.example" }).site).toBe("4");
  });

  it("does not load when the host leaves tracking disabled", () => {
    loadMatomo(tracker);
    expect((window as Window)._paq).toBeUndefined();
    expect(document.head.appendChild).not.toHaveBeenCalled();
  });

  it("loads cookieless without consent when enabled", () => {
    enableTracking();
    loadMatomo(tracker, "user-42");
    const paq = (window as Window)._paq as unknown[][];
    const requireAt = paq.findIndex((row) => row[0] === "requireCookieConsent");
    const disableAt = paq.findIndex((row) => row[0] === "disableCookies");
    const trackAt = paq.findIndex((row) => row[0] === "trackPageView");
    expect(requireAt).toBeGreaterThanOrEqual(0);
    expect(disableAt).toBeGreaterThan(requireAt);
    expect(trackAt).toBeGreaterThan(disableAt);
    expect(paq.some((row) => row[0] === "setUserId")).toBe(false);
    expect(paq.some((row) => row[0] === "setSiteId" && row[1] === "4")).toBe(true);
  });

  it("loads on Stage only with the test switch, not via consent query", () => {
    stubLocation("shop-stage.example", "?shell_consent=1");
    loadMatomo(tracker);
    expect((window as Window)._paq).toBeUndefined();

    stubLocation("shop-stage.example", "?shell_matomo_test=1");
    loadMatomo(tracker);
    expect(((window as Window)._paq as unknown[][]).some((row) => row[0] === "setSiteId")).toBe(true);
    expect(window.sessionStorage.getItem(MATOMO_TEST_STORAGE_KEY)).toBe("1");
  });

  it("enables cookies and user id after statistik consent", () => {
    enableTracking();
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ statistik: true, marketing: false, zeitpunkt: "2026-01-01T00:00:00.000Z", version: 1 }),
    );
    loadMatomo(tracker, "user-42");
    const paq = (window as Window)._paq as unknown[][];
    expect(paq.some((row) => row[0] === "setCookieConsentGiven")).toBe(true);
    expect(paq.some((row) => row[0] === "setUserId" && row[1] === "user-42")).toBe(true);
    trackFunnel("upload", "abc");
    expect(paq.some((row) => row[0] === "trackEvent" && row[2] === "upload")).toBe(true);
  });

  it("ignores consent postMessage from unknown origins", () => {
    onConsentMessage({
      origin: "https://evil.example",
      data: { type: "shell:consent", consent: { statistik: true, marketing: false } },
    } as MessageEvent);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
