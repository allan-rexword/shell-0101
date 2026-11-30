import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_QUERY,
  LEGACY_CONSENT_COOKIE,
  STORAGE_KEY,
  consentAusMessage,
  consentQueryValue,
  ladeConsent,
  parseConsentQuery,
  privacySignal,
  readConsent,
  speichereConsent,
  withConsentQuery,
} from "./storage";

function storage() {
  const values = new Map<string, string>();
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

describe("consent storage", () => {
  let cookieWrites: string[];
  let cookies: string;
  beforeEach(() => {
    cookieWrites = [];
    cookies = "";
    const win = Object.assign(new EventTarget(), {
      localStorage: storage(),
      sessionStorage: storage(),
      location: { hostname: "app.example", protocol: "https:", origin: "https://app.example", href: "https://app.example/" },
      parent: { postMessage: vi.fn(), location: { origin: "https://app.example" } },
      opener: null,
    });
    vi.stubGlobal("window", win);
    vi.stubGlobal("document", {
      get cookie() {
        return cookies;
      },
      set cookie(value: string) {
        cookieWrites.push(value);
        const pair = value.split(";")[0] ?? "";
        const [name, ...rest] = pair.split("=");
        if (/max-age=0/i.test(value)) {
          cookies = cookies
            .split(";")
            .map((t) => t.trim())
            .filter((t) => t && !t.startsWith(`${name}=`))
            .join("; ");
          return;
        }
        cookies = cookies ? `${cookies}; ${name}=${rest.join("=")}` : `${name}=${rest.join("=")}`;
      },
    });
    vi.stubGlobal("navigator", { doNotTrack: "0" });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("reads Complianz cookies from the homepage", () => {
    cookies = "cmplz_banner-status=dismissed; cmplz_statistics=allow; cmplz_marketing=deny";
    const state = ladeConsent();
    expect(state?.statistik).toBe(true);
    expect(state?.marketing).toBe(false);
    expect(window.localStorage.getItem(STORAGE_KEY)).toContain('"statistik":true');
  });

  it("writes Complianz cookies and localStorage together", () => {
    speichereConsent({ statistik: true });
    expect(cookieWrites.some((c) => c.startsWith("cmplz_statistics=allow"))).toBe(true);
    expect(cookieWrites.some((c) => c.startsWith("cmplz_banner-status=dismissed"))).toBe(true);
    expect(cookieWrites.some((c) => c.startsWith(`${LEGACY_CONSENT_COOKIE}=1`))).toBe(true);
    expect(cookieWrites.every((c) => !c.includes("domain="))).toBe(true);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}").statistik).toBe(true);
    expect(readConsent()).toBe("1");
    const posted = (window.parent as unknown as { postMessage: ReturnType<typeof vi.fn> }).postMessage.mock.calls;
    expect(posted).toEqual([[expect.objectContaining({ type: "shell:consent" }), "https://app.example"]]);
  });

  it("parses URL handoff and appends it to outbound links", () => {
    expect(parseConsentQuery(`?${CONSENT_QUERY}=1`)?.statistik).toBe(true);
    expect(parseConsentQuery("?matomo_consent=1")?.statistik).toBe(true);
    const href = withConsentQuery("https://localhost/intern", {
      statistik: true,
      marketing: false,
      zeitpunkt: "2026-01-01T00:00:00.000Z",
      version: 1,
    });
    expect(href).toContain(`${CONSENT_QUERY}=1`);
    expect(consentQueryValue({ statistik: false, marketing: false, zeitpunkt: "", version: 1 })).toBe("0");
  });

  it("accepts postMessage payloads from other apps", () => {
    const state = consentAusMessage({
      type: "shell:consent",
      consent: { statistik: true, marketing: false },
    });
    expect(state?.statistik).toBe(true);
    expect(consentAusMessage({ type: "other" })).toBeNull();
  });

  it("treats GPC as rejection", () => {
    vi.stubGlobal("navigator", { globalPrivacyControl: true });
    expect(privacySignal()).toBe(true);
    expect(readConsent()).toBe("0");
  });
});
