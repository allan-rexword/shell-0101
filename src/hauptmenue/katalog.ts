import type { AppId, ShellApp } from "../config";
import type { KontoSprache } from "./konto-stand";

export type KatalogGruppeId = "vorbereiten" | "selfpublishing" | "verlag" | "extras";

export type KatalogI18n = Record<KontoSprache, string>;

export type KatalogGruppe = {
  id: KatalogGruppeId;
  /** Self-publishing and the publisher path are alternatives, not sequential steps. */
  alternative: boolean;
  label: KatalogI18n;
};

export type KatalogEintrag = {
  id: AppId;
  group: KatalogGruppeId;
  label: KatalogI18n;
  claim: KatalogI18n;
  /** Partner/Fahrplan step ids and host aliases that should use this entry. */
  aliases: readonly string[];
};

export const APP_KATALOG_GRUPPEN: readonly KatalogGruppe[] = [
  {
    id: "vorbereiten",
    alternative: false,
    label: {
      de: "Vorbereiten und verbessern",
      en: "Prepare and improve",
      fr: "Préparer et améliorer",
      es: "Preparar y mejorar",
      it: "Preparare e migliorare",
      nl: "Voorbereiden en verbeteren",
      pt: "Preparar e melhorar",
    },
  },
  {
    id: "selfpublishing",
    alternative: true,
    label: {
      de: "Self-Publishing",
      en: "Self-publishing",
      fr: "Autoédition",
      es: "Autoedición",
      it: "Self-publishing",
      nl: "Selfpublishing",
      pt: "Autopublicação",
    },
  },
  {
    id: "verlag",
    alternative: true,
    label: {
      de: "Verlag suchen",
      en: "Find a publisher",
      fr: "Trouver un éditeur",
      es: "Buscar una editorial",
      it: "Cercare un editore",
      nl: "Uitgeverij zoeken",
      pt: "Procurar uma editora",
    },
  },
  {
    id: "extras",
    alternative: false,
    label: {
      de: "Extras",
      en: "Extras",
      fr: "Extras",
      es: "Extras",
      it: "Extra",
      nl: "Extra's",
      pt: "Extras",
    },
  },
];

/**
 * Canonical names, claims, groups, and order for App wechseln and Fahrplan.
 * Hosts keep `id`, hrefs, and deep links; labels/claims come from here.
 */
export const APP_KATALOG: readonly KatalogEintrag[] = [
  {
    id: "analyse",
    group: "vorbereiten",
    aliases: ["gutachten", "xray", "x-ray", "xray_gutachten", "analyse_start", "manuskript-analyse", "manuskript_analyse"],
    label: { de: "Gutachten (X-Ray)", en: "Manuscript Assessment (X-Ray)", fr: "Expertise (X-Ray)", es: "Informe de manuscrito (X-Ray)", it: "Perizia (X-Ray)", nl: "Manuscriptbeoordeling (X-Ray)", pt: "Avaliação de manuscrito (X-Ray)" },
    claim: {
      de: "Potenzial und Zusammenhänge im Manuskript erkennen",
      en: "See potential and connections in the manuscript",
      fr: "Repérer le potentiel et les liens dans le manuscrit",
      es: "Reconocer el potencial y las conexiones en el manuscrito",
      it: "Riconoscere il potenziale e i collegamenti nel manoscritto",
      nl: "Potentieel en verbanden in het manuscript herkennen",
      pt: "Reconhecer o potencial e as relações no manuscrito",
    },
  },
  {
    id: "editor",
    group: "vorbereiten",
    aliases: ["text-editor", "lektorat", "korrektur", "feinschliff"],
    label: { de: "Textbuddy Editor", en: "Textbuddy Editor", fr: "Éditeur Textbuddy", es: "Editor Textbuddy", it: "Editor Textbuddy", nl: "Textbuddy Editor", pt: "Editor Textbuddy" },
    claim: {
      de: "Text lesen, bearbeiten und automatisch verbessern",
      en: "Read, edit, and improve the text automatically",
      fr: "Lire, modifier et améliorer le texte automatiquement",
      es: "Leer, editar y mejorar el texto automáticamente",
      it: "Leggere, modificare e migliorare il testo automaticamente",
      nl: "Tekst lezen, bewerken en automatisch verbeteren",
      pt: "Ler, editar e melhorar o texto automaticamente",
    },
  },
  {
    id: "organizer",
    group: "vorbereiten",
    aliases: ["story-studio"],
    label: { de: "Organizer", en: "Organizer", fr: "Organizer", es: "Organizer", it: "Organizer", nl: "Organizer", pt: "Organizer" },
    claim: {
      de: "Alle Manuskripte und der Überblick",
      en: "All manuscripts and your overview",
      fr: "Tous les manuscrits et la vue d’ensemble",
      es: "Todos los manuscritos y tu visión general",
      it: "Tutti i manoscritti e la tua visione d’insieme",
      nl: "Alle manuscripten en je overzicht",
      pt: "Todos os manuscritos e a tua visão geral",
    },
  },
  {
    id: "layout",
    group: "selfpublishing",
    aliases: ["buchsatz", "satz", "typesetting"],
    label: { de: "Buchsatz", en: "Typesetting", fr: "Mise en pages", es: "Maquetación", it: "Impaginazione", nl: "Boekopmaak", pt: "Paginação" },
    claim: {
      de: "Druckfertiges PDF und E-Book erzeugen",
      en: "Create a print-ready PDF and ebook",
      fr: "Produire le PDF prêt à imprimer et l’ebook",
      es: "Crear un PDF listo para imprimir y un ebook",
      it: "Creare PDF pronto per la stampa ed ebook",
      nl: "Drukklare pdf en e-book maken",
      pt: "Criar PDF pronto a imprimir e ebook",
    },
  },
  {
    id: "cover",
    group: "selfpublishing",
    aliases: ["umschlag", "umschlag-designer", "cover-designer", "cover_designer"],
    label: { de: "Umschlag-Designer", en: "Cover designer", fr: "Concepteur de couverture", es: "Diseñador de cubiertas", it: "Designer di copertine", nl: "Omslagontwerper", pt: "Designer de capas" },
    claim: {
      de: "Umschlag für Druck und E-Book gestalten",
      en: "Design the cover for print and ebook",
      fr: "Concevoir la couverture pour l’imprimé et l’ebook",
      es: "Diseñar la cubierta para impresión y ebook",
      it: "Progettare la copertina per stampa ed ebook",
      nl: "Omslag voor druk en e-book ontwerpen",
      pt: "Conceber a capa para impressão e ebook",
    },
  },
  {
    id: "mockups",
    group: "selfpublishing",
    aliases: ["mockup", "3d-mockup", "3d-mockups"],
    label: { de: "3D-Mockups", en: "3D mockups", fr: "Mockups 3D", es: "Mockups 3D", it: "Mockup 3D", nl: "3D-mock-ups", pt: "Mockups 3D" },
    claim: {
      de: "3D-Ansichten des Buchs generieren",
      en: "Generate 3D views of the book",
      fr: "Générer des vues 3D du livre",
      es: "Generar vistas 3D del libro",
      it: "Generare viste 3D del libro",
      nl: "3D-weergaven van het boek genereren",
      pt: "Gerar vistas 3D do livro",
    },
  },
  {
    id: "audio",
    group: "selfpublishing",
    aliases: ["hoerbuch", "hörbuch", "audiobook"],
    label: { de: "Hörbuch", en: "Audiobook", fr: "Livre audio", es: "Audiolibro", it: "Audiolibro", nl: "Luisterboek", pt: "Audiolivro" },
    claim: {
      de: "Dein eigenes Hörbuch produzieren",
      en: "Produce your own audiobook",
      fr: "Produis ton propre livre audio",
      es: "Produce tu propio audiolibro",
      it: "Produci il tuo audiolibro",
      nl: "Produceer je eigen luisterboek",
      pt: "Produz o teu próprio audiolivro",
    },
  },
  {
    id: "selfpublishing",
    group: "selfpublishing",
    aliases: ["veroeffentlichung", "veröffentlichung", "pod", "selbst-veroeffentlichen", "self-publishing"],
    label: { de: "Veröffentlichung", en: "Publishing", fr: "Publication", es: "Publicación", it: "Pubblicazione", nl: "Publicatie", pt: "Publicação" },
    claim: {
      de: "In Buchhandlungen und Online-Shops",
      en: "In bookstores and online shops",
      fr: "En librairie et dans les boutiques en ligne",
      es: "En librerías y tiendas online",
      it: "Nelle librerie e nei negozi online",
      nl: "In boekhandels en online winkels",
      pt: "Em livrarias e lojas online",
    },
  },
  {
    id: "expose",
    group: "verlag",
    aliases: ["exposé", "verlag", "verlagssuche", "einreichung"],
    label: { de: "Exposé & Verlag", en: "Proposal & publishers", fr: "Synopsis et éditeurs", es: "Propuesta y editoriales", it: "Proposta ed editori", nl: "Voorstel & uitgevers", pt: "Proposta e editoras" },
    claim: {
      de: "Verlagssuche und Einreichungspaket vorbereiten",
      en: "Prepare the publisher search and submission pack",
      fr: "Préparer la recherche d’éditeur et le dossier de soumission",
      es: "Preparar la búsqueda de editorial y el paquete de envío",
      it: "Preparare la ricerca dell’editore e il pacchetto di presentazione",
      nl: "Zoektocht naar een uitgever en inzendpakket voorbereiden",
      pt: "Preparar a procura de editora e o dossier de submissão",
    },
  },
  {
    id: "metadaten",
    group: "extras",
    aliases: ["buchdaten", "metadata", "meta"],
    label: { de: "Metadaten", en: "Metadata", fr: "Métadonnées", es: "Metadatos", it: "Metadati", nl: "Metadata", pt: "Metadados" },
    claim: {
      de: "Buchdaten und Ausgaben erfassen",
      en: "Capture book data and editions",
      fr: "Saisir les données du livre et les éditions",
      es: "Registrar los datos del libro y las ediciones",
      it: "Registrare i dati del libro e le edizioni",
      nl: "Boekgegevens en edities vastleggen",
      pt: "Registar os dados do livro e as edições",
    },
  },
];

const BY_ID = new Map(APP_KATALOG.map((e) => [e.id, e]));
const ALIAS_TO_ID = new Map<string, AppId>();
for (const e of APP_KATALOG) {
  ALIAS_TO_ID.set(norm(e.id), e.id);
  for (const a of e.aliases) ALIAS_TO_ID.set(norm(a), e.id);
}

const GROUP_ALIASES: Record<string, KatalogGruppeId> = {
  vorbereiten: "vorbereiten",
  manuskript_pruefen: "vorbereiten",
  manuskript_pruefen_und_verbessern: "vorbereiten",
  prepare: "vorbereiten",
  selfpublishing: "selfpublishing",
  selbstverlag: "selfpublishing",
  selbst_verlegen: "selfpublishing",
  satz: "selfpublishing",
  buchsatz: "selfpublishing",
  verlag: "verlag",
  verlag_suchen: "verlag",
  expose: "verlag",
  extras: "extras",
  metadaten: "extras",
};

function norm(v: string): string {
  return v.trim().toLowerCase().replace(/ß/g, "ss");
}

export function katalogEintrag(id: string | undefined | null): KatalogEintrag | undefined {
  if (!id?.trim()) return undefined;
  const mapped = ALIAS_TO_ID.get(norm(id));
  return mapped ? BY_ID.get(mapped) : undefined;
}

export function katalogGruppe(id: string | undefined | null): KatalogGruppe | undefined {
  if (!id?.trim()) return undefined;
  const mapped = GROUP_ALIASES[norm(id).replace(/-/g, "_")];
  return APP_KATALOG_GRUPPEN.find((g) => g.id === mapped || g.id === id);
}

export function katalogIndex(id: string): number {
  const entry = katalogEintrag(id);
  if (!entry) return APP_KATALOG.length + 1;
  return APP_KATALOG.findIndex((e) => e.id === entry.id);
}

export function applyKatalog(app: ShellApp, sprache: KontoSprache = "de"): ShellApp {
  const entry = katalogEintrag(app.id);
  if (!entry) return app;
  return {
    ...app,
    label: app.brandLabel?.trim() || entry.label[sprache],
    claim: entry.claim[sprache],
    group: entry.group,
  };
}

export function applyKatalogApps(apps: readonly ShellApp[] | undefined, sprache: KontoSprache = "de"): ShellApp[] {
  return (apps ?? []).map((app) => applyKatalog(app, sprache));
}

export type MenueAppGruppe = {
  group: { id: KatalogGruppeId; label: string; alternative: boolean } | null;
  apps: ShellApp[];
};

export function menueAppGruppen(aktuelleApp: AppId, apps?: ShellApp[], sprache: KontoSprache = "de"): MenueAppGruppe[] {
  const list = applyKatalogApps(apps, sprache).filter((app) => app.id !== aktuelleApp);
  const buckets = new Map<KatalogGruppeId, ShellApp[]>();
  const rest: ShellApp[] = [];
  for (const app of list) {
    const entry = katalogEintrag(app.id);
    if (!entry) {
      rest.push(app);
      continue;
    }
    const bucket = buckets.get(entry.group) ?? [];
    bucket.push(app);
    buckets.set(entry.group, bucket);
  }
  const sections: MenueAppGruppe[] = [];
  for (const g of APP_KATALOG_GRUPPEN) {
    const items = buckets.get(g.id);
    if (!items?.length) continue;
    items.sort((a, b) => katalogIndex(a.id) - katalogIndex(b.id));
    sections.push({
      group: { id: g.id, label: g.label[sprache], alternative: g.alternative },
      apps: items,
    });
  }
  if (rest.length) sections.push({ group: null, apps: rest });
  return sections;
}

/** Partner step ids may carry a product prefix (<produkt>_<schritt>); the part after the first "_" is tried last. */
function schrittOhnePraefix(id: string | undefined | null): string | undefined {
  const v = id?.trim() ?? "";
  const i = v.indexOf("_");
  return i > 0 && i < v.length - 1 ? v.slice(i + 1) : undefined;
}

export function katalogAppIdFuerSchritt(id: string | undefined | null, app?: string | null): AppId | undefined {
  return katalogEintrag(app)?.id ?? katalogEintrag(id)?.id ?? katalogEintrag(schrittOhnePraefix(id))?.id;
}
