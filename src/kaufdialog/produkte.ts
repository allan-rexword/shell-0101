/** Gemeinsame Produktdaten: nur im Kaufdialog-Paket pflegen und unverändert kopieren. */
export type EinmalAngebot = {
  id: string;
  title: string;
  preisEur: number;
  zeichen: number;
  /** WooCommerce-Produkt; Document-Flat hat auf Stage eine eigene ID. */
  wooId: number;
  wooIdStage?: number;
  einheit: string;
  empfohlen?: boolean;
  punkte: string[];
  nichtEnthalten?: string[];
};

export const EINMAL_ANGEBOTE: EinmalAngebot[] = [
  {
    id: "document-flat",
    title: "Document-Flat",
    preisEur: 95,
    zeichen: 20_000_000,
    wooId: 4307,
    wooIdStage: 8011,
    einheit: "einmalig, pro Manuskript",
    empfohlen: true,
    punkte: [
      "Manuskript-Analyse automatisch (×4 inkl. Aktualisierung)",
      "Korrektur und Stil, beliebig viele Läufe im Kontingent",
      "Analysen, Lektoratskommentare, Editor",
      "Buchsatz Print + E-Book (×2 je Format)",
      "3D-Cover-Mockups inklusive",
      "Audio ×20",
    ],
    nichtEnthalten: [],
  },
  {
    id: "tages-pass",
    title: "Tages-Pass",
    preisEur: 45,
    zeichen: 5_000_000,
    wooId: 4707,
    einheit: "einmalig, 24 Stunden",
    punkte: [
      "Alle Text-Module, Manuskript-Analyse aus dem Kontingent",
      "Buchsatz Print + E-Book inklusive",
      "3D-Cover-Mockups inklusive",
    ],
    nichtEnthalten: ["Audiobuch separat", "Keine Verlängerung"],
  },
];

export const ZEICHEN_PAKETE = [
  { zeichen: 500_000, preisEur: 20, wooId: 4286 },
  { zeichen: 1_500_000, preisEur: 50, wooId: 4289 },
  { zeichen: 3_000_000, preisEur: 80, wooId: 4292 },
] as const;

export type Tarif = {
  id: string;
  name: string;
  monatEur: number;
  zeichen: number | null;
  zeichenLabel: string;
  buchsatzEur: number | null; // null = inklusive
  wooId?: number;
  vielschreiber?: boolean;
};

export const TARIFE: Tarif[] = [
  { id: "gratis", name: "Gratis", monatEur: 0, zeichen: null, zeichenLabel: "zum Kennenlernen", buchsatzEur: 29 },
  { id: "hobby", name: "Hobby", monatEur: 15, zeichen: 300_000, zeichenLabel: "300.000 Zeichen", buchsatzEur: 29, wooId: 6426 },
  { id: "author", name: "Author", monatEur: 30, zeichen: 1_000_000, zeichenLabel: "1 Mio. Zeichen", buchsatzEur: null, wooId: 7218 },
  { id: "unlimited", name: "Unlimited", monatEur: 75, zeichen: 10_000_000, zeichenLabel: "10 Mio. Zeichen Fair-Use", buchsatzEur: null, wooId: 7220, vielschreiber: true },
];
