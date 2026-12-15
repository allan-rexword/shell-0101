import { describe, expect, test } from "vitest";
import { fehlendeZeichen, kaufOptionen, optimaleZeichenPakete, vergleicheKaufOptionen } from "./berechnung";
import { kassenUrl } from "./kasse";

const summe = (option) => option.positionen.map((p) => `${p.produkt.key}:${p.menge}`).join("+");

describe("Kauf-Dialog: optimale Zeichenpakete", () => {
  test("kleiner Fehlbetrag: genau 1 × 500.000 für 20 €", () => {
    const option = kaufOptionen({ fehlbetrag: 1 })[0];
    expect(option.gesamtPreis).toBe(20);
    expect(summe(option)).toBe("zeichen-500000:1");
  });

  test("Paket-Mix mit Überdeckung: 4 Mio. = 3 Mio. + 2 × 500.000", () => {
    const pakete = optimaleZeichenPakete(4_000_000);
    expect(pakete.find((p) => p.produkt.zeichen === 500_000)?.menge).toBe(2);
    expect(pakete.find((p) => p.produkt.zeichen === 3_000_000)?.menge).toBe(1);
    expect(pakete.reduce((s, p) => s + p.gesamtPreis, 0)).toBe(120);
  });

  test("Grenzen genau auf Paketgröße bleiben ein einzelnes Paket", () => {
    for (const [bedarf, key, preis] of [[500_000, "zeichen-500000", 20], [1_500_000, "zeichen-1500000", 50], [3_000_000, "zeichen-3000000", 80]]) {
      const pakete = optimaleZeichenPakete(bedarf);
      expect(pakete.map((p) => `${p.produkt.key}:${p.menge}`)).toEqual([`${key}:1`]);
      expect(pakete[0].gesamtPreis).toBe(preis);
    }
  });

  test("22,5 Mio.: Document-Flat + 1 × 3 Mio. für 175 € schlägt Unlimited + Pakete", () => {
    const optionen = kaufOptionen({ fehlbetrag: 22_500_000, aktuellerTarif: "Author" });
    const beste = optionen[0];
    expect(beste.gesamtPreis).toBe(175);
    expect(summe(beste)).toBe("document-flat:1+zeichen-3000000:1");
    expect(beste.gesamtPreis).toBeLessThan(475);
    expect(optionen.some((o) => o.positionen[0]?.produkt.key === "tarif-unlimited")).toBe(true);
  });

  test("Preisgleichstand: weniger Pakete, dann ohne Grundprodukt", () => {
    const basis = kaufOptionen({ fehlbetrag: 500_000 })[0];
    const mitPaketen = { ...basis, mitGrundprodukt: true, paketAnzahl: 2 };
    expect(vergleicheKaufOptionen(basis, mitPaketen)).toBeLessThan(0);
    const gleichViele = { ...basis, mitGrundprodukt: true };
    expect(vergleicheKaufOptionen(basis, gleichViele)).toBeLessThan(0);
  });

  test("Fehlbetrag 0 oder negativ: keine Option und kein Dialog", () => {
    expect(kaufOptionen({ fehlbetrag: 0 })).toEqual([]);
    expect(kaufOptionen({ fehlbetrag: -10 })).toEqual([]);
    expect(fehlendeZeichen(100, 100)).toBe(0);
    expect(fehlendeZeichen(100, 150)).toBe(0);
  });

  test("nur echte Tarif-Upgrades; Audio ohne Monatstarif und Tages-Pass", () => {
    expect(kaufOptionen({ fehlbetrag: 2_000_000, aktuellerTarif: "Unlimited" }).some((o) => o.positionen[0]?.produkt.art === "tarif")).toBe(false);
    expect(kaufOptionen({ fehlbetrag: 2_000_000, aktuellerTarif: "Hobby" }).some((o) => o.positionen[0]?.produkt.key === "tarif-author")).toBe(true);
    expect(kaufOptionen({ fehlbetrag: 2_000_000, aktuellerTarif: "Autor" }).some((o) => o.positionen[0]?.produkt.key === "tarif-unlimited")).toBe(true);
    const audio = kaufOptionen({ fehlbetrag: 2_000_000, aktuellerTarif: "Hobby", audio: true });
    expect(audio.some((o) => ["tarif", "einmal"].includes(o.positionen[0]?.produkt.art ?? "") && o.positionen[0]?.produkt.key !== "document-flat")).toBe(false);
  });

  test("aktive Document-Flat wird nicht erneut verkauft", () => {
    expect(kaufOptionen({ fehlbetrag: 22_500_000, documentFlatAktiv: true }).some((o) => o.positionen.some((p) => p.produkt.key === "document-flat"))).toBe(false);
  });
});

describe("Direkter Kassen-Handoff", () => {
  test("Stage: Document-Flat 8011 und genau die empfohlenen Produkte", () => {
    const beste = kaufOptionen({ fehlbetrag: 22_500_000, aktuellerTarif: "Author" })[0];
    expect(kassenUrl(beste, "https://shop-stage.example")).toBe("https://shop-stage.example/kasse/?sgo_cart=8011:1,4292:1&currency=EUR&sgo_lang=de");
  });

  test("Live: Document-Flat 4307; Mengen stehen als id:menge im Warenkorb", () => {
    const beste = kaufOptionen({ fehlbetrag: 22_500_000, aktuellerTarif: "Author" })[0];
    expect(kassenUrl(beste, "https://shop.example")).toBe("https://shop.example/kasse/?sgo_cart=4307:1,4292:1&currency=EUR&sgo_lang=de");
    const zwei = kaufOptionen({ fehlbetrag: 1_000_000 })[0];
    expect(kassenUrl(zwei, "https://shop.example")).toContain("sgo_cart=4286:2&currency=EUR");
  });
});
