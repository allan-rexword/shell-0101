import { expect, test } from "vitest";
import {
  KAUF_VERBUCHUNG_INTERVAL_MS,
  KAUF_VERBUCHUNG_TIMEOUT_MS,
  kaufStandAusRefresh,
  kaufStandGeaendert,
  kaufStandGeladen,
  kaufStandVergleichbar,
  pollKaufVerbuchung,
} from "./kauf-verbuchung";

test("Stand nur aus sicheren Zahlen, ohne erfundene Werte", () => {
  expect(kaufStandAusRefresh({ zeichen: 10, tarif: "Hobby", documentFlatGuthaben: 2, paket_zeichen: 9 })).toEqual({ zeichen: 10, tarif: "Hobby", documentFlatGuthaben: 2, paketZeichen: 9 });
  expect(kaufStandAusRefresh({ zeichen: -1, tarif: "  ", documentFlatGuthaben: Number.NaN })).toEqual({});
  expect(kaufStandAusRefresh(null)).toEqual({});
});

test("Verbucht bei mehr Zeichen, mehr Document-Flat oder neuem Tarif", () => {
  expect(kaufStandGeaendert({ zeichen: 10 }, { zeichen: 50 })).toBe(true);
  expect(kaufStandGeaendert({ documentFlatGuthaben: 0 }, { documentFlatGuthaben: 1 })).toBe(true);
  expect(kaufStandGeaendert({ tarif: "Hobby" }, { tarif: "Autor" })).toBe(true);
  expect(kaufStandGeaendert({ zeichen: 50 }, { zeichen: 50 })).toBe(false);
  expect(kaufStandGeaendert({ zeichen: 50 }, { zeichen: 40 })).toBe(false);
});

test("Verbucht bei mehr Paketzeichen, auch wenn der Tarif-Rest gleich bleibt", () => {
  expect(kaufStandAusRefresh({ zeichen: 10, paket_zeichen: 4000 }).paketZeichen).toBe(4000);
  expect(kaufStandGeaendert({ zeichen: 10, tarif: "Hobby", paketZeichen: 0 }, { zeichen: 10, tarif: "Hobby", paketZeichen: 50_000 })).toBe(true);
  expect(kaufStandGeaendert({ zeichen: 10, tarif: "Hobby" }, { zeichen: 10, tarif: "Hobby", paketZeichen: 50_000 })).toBe(true);
  expect(kaufStandGeaendert({ zeichen: 10, tarif: "Hobby", paketZeichen: 50_000 }, { zeichen: 10, tarif: "Hobby", paketZeichen: 50_000 })).toBe(false);
  expect(kaufStandVergleichbar({ paketZeichen: 0 }, { paketZeichen: 0 })).toBe(true);
});

test("sofort verbucht, wenn der erste Refresh schon über dem Ausgangsstand liegt", async () => {
  const refresh = async () => ({ zeichen: 80 });
  expect(await pollKaufVerbuchung({ refresh, baseline: { zeichen: 10 }, sleep: async () => { throw new Error("kein Warten"); } })).toBe("booked");
});

test("pollt im Intervall, bis Zeichen steigen, ohne Aktion zu starten", async () => {
  const waits = [];
  let n = 0;
  let t = 0;
  const refresh = async () => ({ zeichen: n++ < 2 ? 10 : 40 });
  const result = await pollKaufVerbuchung({
    refresh,
    baseline: { zeichen: 10 },
    now: () => t,
    sleep: async (ms) => { waits.push(ms); t += ms; },
  });
  expect(result).toBe("booked");
  expect(waits).toEqual([KAUF_VERBUCHUNG_INTERVAL_MS, KAUF_VERBUCHUNG_INTERVAL_MS]);
  expect(n).toBe(3);
});

test("ohne vergleichbaren Stand nur ein Refresh, kein Polling", async () => {
  let n = 0;
  const refresh = async () => { n++; return undefined; };
  expect(await pollKaufVerbuchung({ refresh, baseline: {}, sleep: async () => { throw new Error("kein Warten"); } })).toBe("unknown");
  expect(n).toBe(1);
  expect(kaufStandVergleichbar({ zeichen: 1 }, {})).toBe(false);
});

test("vorbelegtes Document-Flat-0 ist kein geladener Ausgangsstand", () => {
  expect(kaufStandGeladen({ documentFlatGuthaben: 0 })).toBe(false);
  expect(kaufStandGeladen({})).toBe(false);
  expect(kaufStandGeladen({ zeichen: 0 })).toBe(true);
  expect(kaufStandGeladen({ paketZeichen: 0 })).toBe(true);
  expect(kaufStandGeladen({ tarif: "Hobby" })).toBe(true);
  expect(kaufStandVergleichbar({ documentFlatGuthaben: 0 }, { documentFlatGuthaben: 0 })).toBe(false);
});

test("nur Document-Flat-0 pollt nicht 30 s", async () => {
  let n = 0;
  expect(await pollKaufVerbuchung({
    refresh: async () => { n++; return { documentFlatGuthaben: 0 }; },
    baseline: { documentFlatGuthaben: 0 },
    sleep: async () => { throw new Error("kein Warten"); },
  })).toBe("unknown");
  expect(n).toBe(1);
});

test("pollt Paketzeichen, bis das Guthaben da ist, ohne die Aktion zu starten", async () => {
  let n = 0;
  let t = 0;
  const result = await pollKaufVerbuchung({
    refresh: async () => ({ zeichen: 10, tarif: "Hobby", paketZeichen: n++ < 1 ? 0 : 80_000 }),
    baseline: { zeichen: 10, tarif: "Hobby", paketZeichen: 0 },
    now: () => t,
    sleep: async (ms) => { t += ms; },
  });
  expect(result).toBe("booked");
  expect(n).toBe(2);
});

test("Timeout nach 30 s ohne Start, wenn der Stand gleich bleibt", async () => {
  const waits = [];
  let t = 0;
  const result = await pollKaufVerbuchung({
    refresh: async () => ({ zeichen: 10 }),
    baseline: { zeichen: 10 },
    now: () => t,
    sleep: async (ms) => { waits.push(ms); t += ms; },
  });
  expect(result).toBe("timeout");
  expect(waits.length).toBeGreaterThan(1);
  expect(waits.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(KAUF_VERBUCHUNG_TIMEOUT_MS);
});

test("abgebrochener Poll startet nichts", async () => {
  expect(await pollKaufVerbuchung({
    refresh: async () => ({ zeichen: 10 }),
    baseline: { zeichen: 10 },
    signal: AbortSignal.abort(),
    sleep: async () => { throw new Error("kein Warten"); },
  })).toBe("timeout");
});
