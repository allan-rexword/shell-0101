import * as react from 'react';
import { ReactNode, ComponentProps, MouseEvent } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { ClassValue } from 'clsx';

type ShellEnv = "preview" | "live";
declare const DEFAULT_ENV_PARAM = "shell_env";
type ResolveShellEnvInput = {
    hostname?: string;
    search?: string;
    storedMode?: string | null;
    isPreviewHost?: (hostname: string) => boolean;
    extraPreviewHosts?: readonly string[];
    envParam?: string;
};
/** Tight default: localhost, loopback, *.local/*.localhost/*.test, and `{id}-preview` as the first DNS label. */
declare function defaultPreviewHost(hostname: string): boolean;
/**
 * Pure env resolution. SSR / missing hostname defaults to `live`.
 * Query (`envParam`, default `shell_env`) and stored mode override the host rule.
 * Hosts pass `isPreviewHost` plus optional `extraPreviewHosts` (explicit stage slugs).
 */
declare function resolveShellEnv(input?: ResolveShellEnvInput): ShellEnv;
type EnvBoundUrl = string | {
    preview?: string;
    live?: string;
};
/** String applies to both modes. Object form has no silent fallback to the other mode. */
declare function resolveEnvUrl(value: EnvBoundUrl | undefined, env: ShellEnv): string | undefined;
type AppHrefFields = {
    href?: string;
    previewHref?: string;
    liveHref?: string;
};
/**
 * `href` (1.0.x) applies to both modes. In live mode a missing `liveHref` does not fall back to `previewHref`.
 */
declare function resolveAppHref(app: AppHrefFields, env: ShellEnv): string | undefined;

type AppId = string;
type AuftragKontext = {
    auftrag?: string | null | undefined;
    ausgabe?: string | null | undefined;
    /**
     * When `false`, the Fahrplan nav item is omitted even if `auftrag` is set.
     * When `true`, it is shown. When omitted, the shell shows Fahrplan iff `auftrag` is non-empty.
     */
    fahrplan?: boolean | null | undefined;
};
type ShellApp = {
    id: AppId;
    label: string;
    href?: string;
    previewHref?: string;
    liveHref?: string;
    claim?: string;
    /** Host product name; wins over the catalog label (package stays brand-neutral). */
    brandLabel?: string;
    icon?: string | ReactNode;
    optional?: boolean;
    /** Catalog group (`vorbereiten` | `selfpublishing` | `verlag` | `extras`). Filled from the package catalog for known ids. */
    group?: string;
    deepLink?: (ctx: AuftragKontext) => string;
};
type ResolvedShellApp = ShellApp & {
    href: string;
};
type ShellBrand = {
    name: string;
    wordmark: string;
    logo?: ReactNode | string;
};
type ShellUrls = {
    kontoHref: EnvBoundUrl;
    shopHref: EnvBoundUrl;
    loginHref: EnvBoundUrl;
    preiseHref: EnvBoundUrl;
    homepage?: EnvBoundUrl;
    homepageTab?: string;
    organizerHref?: EnvBoundUrl;
    uploadHref?: EnvBoundUrl;
    /** Hostname whose Woo catalog uses `wooIdStage`. Hosts pass this; the package has no built-in shop hosts. */
    shopStageHostname?: string;
};
type ResolvedShellUrls = {
    kontoHref: string;
    shopHref: string;
    loginHref: string;
    preiseHref: string;
    homepage?: string;
    homepageTab?: string;
    organizerHref?: string;
    uploadHref?: string;
    shopStageHostname?: string;
};
type ShellApi = <T>(path: string, init?: RequestInit) => Promise<T>;
type ShellEndpoints = {
    session: string;
    /** SM-138: POST {locale} saves the account language (host backend ui-locale route). */
    uiLocale: string;
    fahrplan: (id: string) => string;
};
type ShellStorageKeys = {
    lang: string;
    consent: string;
    consentEvent: string;
    consentOpenEvent: string;
    consentMessageType: string;
    consentQuery: string;
    consentMigrated: string;
    matomoOptout: string;
    matomoOptoutEvent: string;
    matomoTest: string;
    matomoTestQuery: string;
    kaufChannel: string;
    kaufStorage: string;
    kaufMessageType: string;
    kaufStand: string;
    pendingAktion: string;
    simZeichen: string;
    simKauf: string;
    envMode: string;
};
type ShellConsent = {
    enabled?: boolean;
    matomoSiteId?: string | number;
    matomoUrl?: string;
    origins?: readonly string[];
    skipHosts?: (hostname: string) => boolean;
    cookieDomain?: string;
    cookieDomains?: readonly string[];
};
type LinkProps$1 = ComponentProps<"a"> & {
    app?: string;
    caseId?: string;
};
type LinkFn = (props: LinkProps$1) => ReactNode;
type ShellConfig = {
    brand: ShellBrand;
    apps?: ShellApp[];
    aktuelleApp?: AppId;
    urls: ShellUrls;
    api: ShellApi;
    endpoints?: Partial<ShellEndpoints>;
    storageKeys: Pick<ShellStorageKeys, "lang"> & Partial<Omit<ShellStorageKeys, "lang">>;
    consent?: ShellConsent;
    onLogout?: () => void;
    onKaufHref?: (href: string) => boolean;
    onFahrplan?: () => void;
    /** Hide the Fahrplan nav item when false. Function form can inspect the open case. */
    fahrplanVerfuegbar?: boolean | ((ctx: AuftragKontext) => boolean);
    /** Hide App wechseln when false. On Organizer, omitted without `auftrag` unless overridden. */
    appWechselnVerfuegbar?: boolean | ((ctx: AuftragKontext, aktuelleApp: AppId) => boolean);
    link?: LinkFn;
    previewHost?: (hostname: string) => boolean;
    extraPreviewHosts?: readonly string[];
    envParam?: string;
    /** Pin preview/live. When omitted, `resolveShellEnv` runs (SSR without hostname → live). */
    env?: ShellEnv;
};
type ResolvedShellConfig = {
    brand: ShellBrand;
    apps: ResolvedShellApp[];
    aktuelleApp: AppId;
    urls: ResolvedShellUrls;
    api: ShellApi;
    endpoints: ShellEndpoints;
    storageKeys: ShellStorageKeys;
    consent: Required<Pick<ShellConsent, "enabled">> & ShellConsent;
    onLogout?: () => void;
    onKaufHref?: (href: string) => boolean;
    onFahrplan?: () => void;
    fahrplanVerfuegbar?: boolean | ((ctx: AuftragKontext) => boolean);
    appWechselnVerfuegbar?: boolean | ((ctx: AuftragKontext, aktuelleApp: AppId) => boolean);
    link?: LinkFn;
    previewHost: (hostname: string) => boolean;
    extraPreviewHosts: readonly string[];
    envParam: string;
    env: ShellEnv;
};
declare const DEFAULT_STORAGE_KEYS: ShellStorageKeys;
declare const DEFAULT_ENDPOINTS: ShellEndpoints;
/** Appends `?auftrag=` (or `&auftrag=`) when the host has an order context for GET /session. */
declare function sessionEndpointUrl(sessionPath: string, auftrag?: string | null): string;
declare function resolveApps(apps: readonly ShellApp[] | undefined, env: ShellEnv): ResolvedShellApp[];
declare function resolveShellConfig(config: ShellConfig): ResolvedShellConfig;

type KontoSprache = "de" | "en" | "fr" | "es" | "it" | "nl" | "pt";
type Tarif = {
    name?: string;
    gesamt?: number;
    uebrig?: number;
    erneuertAm?: string;
    ausgeschoepft?: boolean;
    bonus?: number;
};
type TankStatus = "loading" | "error" | "kein_tarif" | "werte";
type KontoStand = {
    tarif?: Tarif | null;
    hasFlatrate?: boolean;
    paketZeichen?: number;
    /** Tarif rest (konto-wide); not LanguageTool / Basis-Korrektur. */
    monatVerfuegbar?: number;
    /** Tarif maximum per period. */
    monatGesamt?: number;
    /** Free basic spell-check quota; never treat as purchasable character balance. */
    basiskorrekturVerfuegbar?: number;
    basiskorrekturGesamt?: number;
    /** Server total: docuflat + tarif + paket (with `?auftrag=` when on an order). */
    zeichenGesamt?: number;
    /** Document-Flat of the open order is active (session with ?auftrag=). */
    hatDocuflat?: boolean;
    /** Remaining Document-Flat characters of the open order. */
    docuflatZeichen?: number;
    unlesbar?: boolean;
    loggedIn?: boolean;
};
type KontoTankView = {
    title: string;
    subtitle: string | null;
    extra: string | null;
    /** Compact count under the tariff bar; not repeated as the title. */
    stand: string | null;
    tooltip: string;
    barPercent: number | null;
    barHidden: boolean;
    barLabel: string;
    showKauf: boolean;
    unavailable: boolean;
};
declare const TANK_LEER_HINT = "Tarif und Zeichenstand sind noch nicht verf\u00FCgbar.";
declare const TANK_KEIN_TARIF_HINT = "Kein aktiver Tarif.";
declare const TANK_FEHLER_HINT = "Tarif konnte nicht geladen werden.";
declare function fmtZeichen(n: number, sprache?: KontoSprache): string;
/**
 * UI language (SM-138): `?lang=` (test override) → `?sgo_lang=` (adopted into cookie) → cookie `sgo_lang`
 * → stored choice (`storageKeys.lang`) → account language from /session → browser language (only after /session) → `"de"`.
 */
declare function uiSprache(storageKey?: string, konto?: unknown): KontoSprache;
/** Same field map as host `readTarif` (app-shell), so session `tarif` can live on the stand. */
declare function readKontoTarif(data: unknown): Tarif | null;
declare function readKontoStand(data: unknown): KontoStand;
declare function hatAktivenTarif(stand: KontoStand): boolean;
declare function hatKontoZahlen(stand: KontoStand): boolean;
declare function tankPercent(t: Tarif): number | null;
declare function tankTooltip(t: Tarif, sprache?: KontoSprache): string | null;
declare function kontoTankTooltip(stand: KontoStand, sprache?: KontoSprache): string | null;
declare function kontoTankView(stand: KontoStand, status?: TankStatus, sprache?: KontoSprache): KontoTankView;
declare function kontoKaufLabel(sprache?: KontoSprache): string;
declare function guthabenNavLabel(_stand?: KontoStand, _status?: TankStatus, sprache?: KontoSprache): string;
/** Compact count for the account submenu; not used as a top-level nav label. */
declare function guthabenStandKurz(stand: KontoStand, status?: TankStatus, sprache?: KontoSprache): string | null;
declare function guthabenNavHref(stand: KontoStand, status: TankStatus, kontoHref: string, shopHref: string): string;

type ShellContextValue = {
    config: ResolvedShellConfig;
    session: unknown;
    konto: KontoStand;
    tarif: Tarif | null;
    tankStatus: TankStatus;
    auth: "loading" | "user" | "guest";
    sprache: ReturnType<typeof uiSprache>;
    refreshSession: () => Promise<unknown>;
};
declare function useShell(): ShellContextValue;
declare function useOptionalShell(): ShellContextValue | null;
declare function ShellProvider({ config, children, queryClient, auftrag, }: {
    config: ShellConfig;
    children: ReactNode;
    queryClient?: QueryClient;
    /** Active order id: session is fetched with `?auftrag=` so `zeichen.gesamt` includes Document-Flat. */
    auftrag?: string | null | undefined;
}): react.JSX.Element;

declare function cn(...inputs: ClassValue[]): string;

type AppIconId = string;
type FahrplanVerfuegbar = boolean | ((ctx: AuftragKontext) => boolean);
type AppWechselnVerfuegbar = boolean | ((ctx: AuftragKontext, aktuelleApp: AppId) => boolean);
type NavKey = "organizer" | "neu" | "apps" | "fahrplan" | "konto" | "preise" | "anmelden" | "registrieren";
declare function catalog(apps?: ShellApp[]): ShellApp[];
declare function menueApps(aktuelleApp: AppId, apps?: ShellApp[], sprache?: KontoSprache): ShellApp[];
/**
 * Fahrplan nav is omitted (not disabled) unless the host says it is available.
 * Precedence: explicit prop/config signal, then `kontext.fahrplan`, then a non-empty `auftrag`.
 */
declare function istFahrplanVerfuegbar(kontext?: AuftragKontext, signal?: FahrplanVerfuegbar | undefined): boolean;
/**
 * App-wechseln nav is omitted (not disabled) on Organizer without an open case,
 * unless the host overrides availability.
 */
declare function istAppWechselnVerfuegbar(aktuelleApp: AppId, kontext?: AuftragKontext, signal?: AppWechselnVerfuegbar | undefined): boolean;
declare function katalogApps(apps?: ShellApp[], sprache?: KontoSprache): ShellApp[];
declare function navOrder(signedIn: boolean): NavKey[];
declare function findApp(id: AppId, apps?: ShellApp[]): ShellApp | undefined;

type KatalogGruppeId = "vorbereiten" | "selfpublishing" | "verlag" | "extras";
type KatalogI18n = Record<KontoSprache, string>;
type KatalogGruppe = {
    id: KatalogGruppeId;
    /** Self-publishing and the publisher path are alternatives, not sequential steps. */
    alternative: boolean;
    label: KatalogI18n;
};
type KatalogEintrag = {
    id: AppId;
    group: KatalogGruppeId;
    label: KatalogI18n;
    claim: KatalogI18n;
    /** Partner/Fahrplan step ids and host aliases that should use this entry. */
    aliases: readonly string[];
};
declare const APP_KATALOG_GRUPPEN: readonly KatalogGruppe[];
/**
 * Canonical names, claims, groups, and order for App wechseln and Fahrplan.
 * Hosts keep `id`, hrefs, and deep links; labels/claims come from here.
 */
declare const APP_KATALOG: readonly KatalogEintrag[];
declare function katalogEintrag(id: string | undefined | null): KatalogEintrag | undefined;
declare function applyKatalog(app: ShellApp, sprache?: KontoSprache): ShellApp;
declare function applyKatalogApps(apps: readonly ShellApp[] | undefined, sprache?: KontoSprache): ShellApp[];
type MenueAppGruppe = {
    group: {
        id: KatalogGruppeId;
        label: string;
        alternative: boolean;
    } | null;
    apps: ShellApp[];
};
declare function menueAppGruppen(aktuelleApp: AppId, apps?: ShellApp[], sprache?: KontoSprache): MenueAppGruppe[];

type UrlConfig = {
    homepage?: string | undefined;
    apps?: ShellApp[] | undefined;
    organizerHref?: string | undefined;
    uploadHref?: string | undefined;
};
/** SM-151: Logo-Link zur Website trägt sgo_lang=<uiSprache> (wie die Kauf-Links aus SM-150), nur an HTTPS-Ziele. */
declare function homepageMitSprache(href: string, lang?: string | null): string;
declare function homepageUrl(cfg?: UrlConfig, lang?: string | null): string;
declare function openHomepage(href: string): Window | null;
declare function appDeepLink(app: AppId | ShellApp, ctx?: AuftragKontext, cfg?: UrlConfig): string;
/** Fahrplan-Ziel: `app` über denselben Katalog wie App-Wechsel, sonst `href`. */
declare function fahrplanZielHref(link: {
    app?: string;
    href?: string;
} | null | undefined, ctx?: AuftragKontext, cfg?: UrlConfig): string;
declare function organizerUploadUrl(returnHref: string, cfg?: UrlConfig): string;

declare function AppWechseln({ aktuelleApp, kontext, urls, link: HostLink, className, apps, sprache, }: {
    aktuelleApp: AppId;
    kontext: AuftragKontext;
    urls: UrlConfig;
    link?: LinkFn | undefined;
    className?: string | undefined;
    apps?: ShellApp[] | undefined;
    sprache?: KontoSprache | undefined;
}): react.JSX.Element;

declare function AppGlyph({ app, className }: {
    app: AppIconId;
    className?: string;
}): react.JSX.Element;

/** Unmodified left-clicks go through the host checkout helper; modified/middle clicks keep the native link. */
declare function kaufNavClick(event: Pick<MouseEvent<HTMLAnchorElement>, "defaultPrevented" | "button" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey" | "preventDefault">, href: string, open?: ((href: string) => boolean) | undefined): void;
declare function TarifTank({ tarif, konto, kontoHref, shopHref, status, sprache, onKaufHref, }: {
    tarif: Tarif | null;
    konto?: KontoStand | undefined;
    kontoHref?: string;
    shopHref?: string | undefined;
    status?: TankStatus;
    sprache?: KontoSprache | undefined;
    onKaufHref?: ((href: string) => boolean) | undefined;
}): react.JSX.Element;
/** SM-138: DE | EN | FR in the account menu. Writes cookie sgo_lang, notifies the host, saves the account language. */
declare function SprachUmschalter({ sprache, onWahl }: {
    sprache?: KontoSprache | undefined;
    onWahl?: ((lang: KontoSprache) => void) | undefined;
}): react.JSX.Element;
declare function KontoDropdown({ kontoHref, shopHref, tarif, konto, status, sprache, sprachwahl, onLogout, onKaufHref, }: {
    kontoHref: string;
    shopHref: string;
    tarif: Tarif | null;
    konto?: KontoStand | undefined;
    status: TankStatus;
    sprache?: KontoSprache | undefined;
    /** SM-139: language switcher (DE/EN/FR) as an entry in the Mein Konto dropdown, on by default in every app; never in the header bar. */
    sprachwahl?: boolean | undefined;
    onLogout: () => void;
    onKaufHref?: ((href: string) => boolean) | undefined;
}): react.JSX.Element;

type NeuesManuskript = {
    mode: "upload";
    onClick: () => void;
    onPdfUpload?: () => void;
} | {
    mode: "organizer";
    returnHref?: string;
    onPdfUpload?: () => void;
};
type HauptmenueAuth = "loading" | "user" | "guest";
type HauptmenueProps = {
    aktuelleApp?: AppId;
    auth?: HauptmenueAuth;
    kontext?: AuftragKontext | undefined;
    urls?: UrlConfig | undefined;
    wordmark?: string;
    brandName?: string;
    logoSrc?: string | undefined;
    logo?: ReactNode;
    link?: LinkFn | undefined;
    neuesManuskript?: NeuesManuskript | undefined;
    onFahrplan?: () => void;
    /** When false, the Fahrplan item is omitted (not disabled). Defaults to a non-empty `kontext.auftrag`. */
    fahrplanVerfuegbar?: FahrplanVerfuegbar;
    /** When false, App wechseln is omitted (not disabled). On Organizer, defaults to a non-empty `kontext.auftrag`; other apps default to shown. */
    appWechselnVerfuegbar?: AppWechselnVerfuegbar;
    kontoHref?: string;
    shopHref?: string;
    loginHref?: string;
    preiseHref?: string;
    tarif?: Tarif | null;
    konto?: KontoStand | undefined;
    tankStatus?: TankStatus;
    sprache?: KontoSprache | undefined;
    /** SM-139: show DE|EN|FR in the account menu (default off; Organizer sets true). */
    sprachwahl?: boolean | undefined;
    onLogout?: () => void;
    className?: string | undefined;
    includeBrand?: boolean | undefined;
    onKaufHref?: ((href: string) => boolean) | undefined;
    apps?: ShellApp[];
};
declare function Hauptmenue(props?: HauptmenueProps): react.JSX.Element;

/** Partner REST path used by Organizer and this panel. */
declare function fahrplanPfad(orderId: string): string;

type FahrplanStatus = "offen" | "laeuft" | "erledigt" | "uebersprungen" | "veraltet" | "demnaechst" | "nicht_verfuegbar" | "optional" | string;
type FahrplanLink = {
    type?: string;
    href?: string;
    app?: string;
    tab?: string;
    cta?: string;
    [key: string]: unknown;
};
type FahrplanSchritt = {
    id: string;
    label: string;
    status: FahrplanStatus;
    etappe?: string;
    cta?: string;
    hint?: string;
    /** Language-neutral reason code for hint (e.g. gutachten_too_short); the shell words it per language. */
    hint_code?: string;
    hint_params?: Record<string, unknown>;
    optional?: boolean;
    coming_soon?: boolean;
    link?: FahrplanLink | null;
};
type FahrplanEtappe = {
    id: string;
    label: string;
    status: FahrplanStatus;
    progress?: {
        done: number;
        total: number;
    };
    steps: FahrplanSchritt[];
};
type FahrplanDokument = {
    order_id: string;
    title?: string;
    ziel?: string | null;
    current_etappe?: string;
    next_step?: FahrplanSchritt | null;
    etappen: FahrplanEtappe[];
};
type FahrplanFetch = (orderId: string, signal?: AbortSignal) => Promise<unknown>;

type LinkProps = ComponentProps<"a"> & {
    app?: string;
    caseId?: string;
};
declare const FAHRPLAN_TIMEOUT_MS = 20000;
declare function FahrplanPanel({ open, onOpenChange, orderId, fetchFahrplan, link: Link, organizerHref, className, timeoutMs, sprache, }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    orderId?: string | null | undefined;
    fetchFahrplan: FahrplanFetch;
    link?: ((props: LinkProps) => ReactNode) | undefined;
    /** Host-built Organizer URL (`?fall=` + order id). */
    organizerHref?: string | undefined;
    className?: string | undefined;
    timeoutMs?: number | undefined;
    sprache?: KontoSprache | undefined;
}): react.JSX.Element | null;

/** Overlay catalog names/order onto a Partner Fahrplan without dropping unknown steps. */
declare function applyKatalogToFahrplan(doc: FahrplanDokument, sprache?: KontoSprache, apps?: readonly ShellApp[]): FahrplanDokument;

declare function parseFahrplan(raw: unknown, fallbackOrderId?: string): FahrplanDokument | null;
declare function statusLabel(status: FahrplanStatus, sprache?: "de" | "en" | "fr" | "es" | "it" | "nl" | "pt"): string;

/** «Too short for a Gutachten (X-Ray)» in DE/EN/FR. FR uses tu. */
declare function gutachtenZuKurzText(minWords: number, words: number, sprache?: KontoSprache): string;
/**
 * Localized step hint. Prefers the backend reason code (hint_code), then recognizes the known
 * German backend sentences (older backends without hint_code), else returns the hint unchanged.
 */
declare function fahrplanHinweis(step: Pick<FahrplanSchritt, "hint" | "hint_code" | "hint_params">, sprache?: KontoSprache): string | undefined;
declare function fahrplanSchrittName(id: string, sprache?: KontoSprache): string | undefined;
declare function fahrplanEtappeName(id: string, sprache?: KontoSprache): string | undefined;
declare function fahrplanZielName(ziel: string | null | undefined, sprache?: KontoSprache): string | undefined;

/** Reine Document-Flat-Vertragstypen und toleranten Parser; keine React- oder API-Abhängigkeit. */
type DocumentFlatStatus = {
    aktiv: boolean;
    ausgeschoepft: boolean;
    zeichen_gesamt: number | null;
    zeichen_verbraucht: number | null;
    zeichen_uebrig: number | null;
    guthaben: number;
    kann_aktivieren: boolean;
};
type DocumentFlatInput = {
    aktiv: boolean;
    ausgeschoepft?: boolean | undefined;
    zeichenUebrig?: number | undefined;
    guthaben?: number | undefined;
    kannAktivieren?: boolean | undefined;
};
type DocumentFlatKonto = {
    guthaben: number;
    produkt_id?: number | undefined;
    quelle?: string | undefined;
};
/** Fehlende oder falsch typisierte Felder erzeugen niemals Guthaben oder eine aktive Flat. */
declare function normalizeDocumentFlatStatus(raw: unknown): DocumentFlatStatus | undefined;
declare function documentFlatInput(status?: DocumentFlatStatus | undefined, legacyAktiv?: boolean): DocumentFlatInput;
/** /session document_flat hat Vorrang; alte optionale Felder bleiben nur als Fallback lesbar. */
declare function readDocumentFlatKonto(raw: unknown): DocumentFlatKonto;

/** Öffentliche, Organizer-unabhängige Produktdarstellung für Kaufdialog und Kasse. */
type KaufProdukt = {
    key: string;
    name: string;
    preisEur: number;
    zeichen: number;
    wooId: number;
    wooIdStage?: number | undefined;
    art: "zeichenpaket" | "einmal" | "tarif";
};
type KaufPosition = {
    produkt: KaufProdukt;
    menge: number;
    gesamtPreis: number;
};
type KaufOption = {
    key: string;
    titel: string;
    positionen: KaufPosition[];
    gesamtPreis: number;
    paketAnzahl: number;
    deckung: number;
    mitGrundprodukt: boolean;
    aktivieren?: boolean;
};

type KaufAktion = {
    name: string;
    /** Echte Server-Zeichen vor dem Faktor; niemals aus Wörtern schätzen. */
    zeichen?: number | undefined;
    faktor?: number | undefined;
    audio?: boolean | undefined;
};
type DocumentFlatActivationResult = {
    schonAktiv?: boolean | undefined;
};
type KaufDialogProps = {
    bedarf: number;
    /** Bedarf ist aus Serverwerten hochgerechnet: Bedarf und Fehlbetrag als «ca.» kennzeichnen. */
    geschaetzt?: boolean | undefined;
    verfuegbar: number;
    aktion: KaufAktion | string;
    waehrung?: string | undefined;
    aktuellerTarif?: string | undefined;
    /** Reiner Eingabewert; Laden und Aktivieren bleiben in der App-Anbindung. */
    docFlat?: DocumentFlatInput | undefined;
    documentFlatProduktId?: number | undefined;
    /** @deprecated Durch docFlat ersetzt. */
    documentFlatAktiv?: boolean | undefined;
    /** @deprecated Ohne docFlat.kannAktivieren wird keine Aktivierung angeboten. */
    documentFlatGuthaben?: number | undefined;
    documentFlatLoading?: boolean | undefined;
    documentFlatError?: string | undefined;
    onRetryDocumentFlat?: (() => void) | undefined;
    /** Muss nach erfolgreicher Aktivierung Sitzung/Fall aktualisieren; startet niemals eine Aktion. */
    onActivateDocumentFlat?: (() => Promise<DocumentFlatActivationResult | unknown>) | undefined;
    shopOrigin?: string | undefined;
    rueckkehr?: string | undefined;
    preiseUrl?: string | undefined;
    missingChars?: number | undefined;
    availableIncludesDocumentFlat?: boolean | undefined;
    onPurchaseStarted?: ((url: string, option: KaufOption) => void) | undefined;
    onClose: () => void;
    /** Auslösender Knopf für zuverlässige Fokus-Rückgabe nach Escape/Schließen. */
    returnFocus?: (() => HTMLElement | null) | undefined;
    onRefresh?: (() => void | Promise<unknown>) | undefined;
    /** Checkout return is polling GET /session; never a start. */
    verbuchungPending?: boolean | undefined;
};
/** Reine Dialog-UI; Optimierung, Document-Flat-Eingaben und Kassen-URLs liegen in separaten Modulen. */
declare function KaufDialog({ bedarf, geschaetzt, verfuegbar, aktion, waehrung, aktuellerTarif, docFlat, documentFlatProduktId, documentFlatAktiv, documentFlatGuthaben, documentFlatLoading, documentFlatError, onRetryDocumentFlat, onActivateDocumentFlat, shopOrigin, preiseUrl, onClose, returnFocus, onRefresh, availableIncludesDocumentFlat, missingChars, onPurchaseStarted, rueckkehr, verbuchungPending, }: KaufDialogProps): react.JSX.Element | null;

/** Hängt sgo_return nur an HTTPS-Ziele; ungültige Rückkehr-Adressen bleiben weg. SM-150: sgo_lang=<uiSprache> geht immer mit, damit Warenkorb/Kasse in der App-Sprache öffnen. */
declare function mitSgoReturn(href: string, rueckkehr?: string): string;
/** Direkter Woo-Kassenhandoff: sgo_cart verlangt serverseitigen Warenkorbersatz; Shopausführung nicht garantiert. */
declare function kassenUrl(option: KaufOption, shopOrigin: string, waehrung?: string, rueckkehr?: string): string;
/**
 * Neuer Tab mit noopener-Sicherheit. `window.open(..., "noopener")` liefert immer null,
 * deshalb zuerst about:blank ohne Feature-String, opener kappen, dann Location setzen.
 * Opener-postMessage entfällt dann; BroadcastChannel/localStorage bleiben der Kanal.
 * `reserviert` überspringt window.open — für Aktivierung nach await, ohne neue Geste.
 */
declare function oeffneCheckoutTab(url: string, reserviert?: Window | null): boolean;
/** Checkout always navigates a fresh tab, never reuses a stale named cart or this window. */
declare function oeffneKasse(option: KaufOption, shopOrigin: string, waehrung: string, onClose: () => void, onPurchaseStarted?: (url: string, option: KaufOption) => void, rueckkehr?: string, reserviert?: Window | null): boolean;

type FallBestandEintrag = {
    id: string;
    document_flat?: boolean | undefined;
    document_flat_status?: DocumentFlatStatus | undefined;
};
/** Organizer-Anbindung injiziert Fallaktualisierung; das Modul selbst kennt keinen API-Client. */
declare function KaufBestandProvider({ cases, refreshCase, children }: {
    cases: readonly FallBestandEintrag[];
    refreshCase?: ((caseId: string) => void | Promise<unknown>) | undefined;
    children: ReactNode;
}): react.JSX.Element;
declare function useFallDocumentFlatStatus(caseId?: string): DocumentFlatInput;
/** Kompatibler boolescher Zugriff für ältere Anzeigen; Karte 3 nutzt den vollständigen Status. */
declare function useFallDocumentFlat(caseId?: string): boolean;
declare function useKaufBestandActions(): {
    setStatus: (caseId: string, status: DocumentFlatStatus) => void;
    refreshCase: ((caseId: string) => void | Promise<unknown>) | undefined;
};

type DocumentFlatRequest = <T>(path: string, init?: RequestInit) => Promise<T>;

type KaufSessionBestand = {
    aktuellerTarif?: string | undefined;
    documentFlatGuthaben: number;
    documentFlatProduktId?: number | undefined;
    simuliert?: boolean | undefined;
    /** Server `zeichen.gesamt` / `gesamt_zeichen` (with `?auftrag=` on orders). */
    zeichenGesamt?: number | undefined;
    /** @deprecated Alias for `zeichenGesamt`; not tariff-only `tarif.zeichen_uebrig`. */
    zeichenUebrig?: number | undefined;
    /** Pack characters from GET /session `paket_zeichen`. */
    paketZeichen?: number | undefined;
};
/** The existing app client retains session, credentials, environment and error handling. */
type KaufDialogAdapter = {
    request: DocumentFlatRequest;
    bestand: KaufSessionBestand;
    shopOrigin: string;
    preiseUrl: string;
    refreshSession: () => void | Promise<unknown>;
    rueckkehrUrl?: ((aktion?: string) => string | undefined) | undefined;
    /** `true`: Nach-Kauf-Popup für Document-Flat auf dem Auftrag (Organizer lässt weg). */
    flatPopup?: boolean | undefined;
    /** Link zurück zum Auftrag von `/kauf-rueckkehr`, wenn der Tab offen bleibt. */
    auftragHref?: ((caseId: string) => string | undefined) | undefined;
    onDocumentFlatActivated?: ((caseId: string) => void | Promise<unknown>) | undefined;
    onPurchaseStarted?: ((url: string, option: KaufOption) => void) | undefined;
    onClose?: (() => void) | undefined;
    tracking?: ((event: "purchase_started" | "document_flat_activated", data: {
        caseId?: string | undefined;
    }) => void) | undefined;
};
declare const createKaufDialogAdapter: (adapter: KaufDialogAdapter) => KaufDialogAdapter;
declare function KaufDialogProvider({ adapter, children }: {
    adapter: KaufDialogAdapter;
    children: ReactNode;
}): react.JSX.Element;
declare function useKaufDialogAdapter(): KaufDialogAdapter;

/** Maps GET /session (optionally `?auftrag=`) into adapter `bestand` fields — no client-side sums. */
declare function kaufBestandFromSession(session: unknown): KaufSessionBestand;

type PaketKaufDialogProps = Pick<KaufDialogProps, "aktion" | "geschaetzt" | "waehrung" | "returnFocus" | "onClose"> & {
    caseId?: string | undefined;
    /** Identifies the caller; the package never starts this action (including xray). */
    mode?: "comments" | "style" | "correct" | "xray" | string | undefined;
    full_chars: number;
    /** Server total includes Document-Flat: do not add its rest a second time. */
    available_chars: number;
    missing_chars?: number | undefined;
    /** Legacy callers may supply tariff rest only; new integrations use the server total. */
    availableIncludesDocumentFlat?: boolean | undefined;
    onRefresh?: (() => void | Promise<unknown>) | undefined;
    verbuchungPending?: boolean | undefined;
};
declare function PaketKaufDialog({ caseId, full_chars, available_chars, missing_chars, availableIncludesDocumentFlat, onRefresh, onClose, verbuchungPending, ...props }: PaketKaufDialogProps): react.JSX.Element;

/** Checkout returns to a closer page on this origin, never a second editor tab. */
declare function rueckkehrUrl(href?: string, aktion?: string, caseId?: string): string | undefined;

type PendingAktion = {
    ts: number;
    aktion: string;
    caseId?: string;
    label?: string;
    /** Warenkorb enthielt mindestens eine Document-Flat (Kaufstart merken). */
    docFlat?: boolean;
    /** Document-Flat-Guthaben beim Kaufstart; Guthaben darüber = gebucht, auch wenn der Kauf in einem anderen Tab/Fenster lief. */
    flatVorher?: number;
    /** Checkout return is polling; show the start dialog only after credit is booked. */
    resume?: boolean;
};

/** Return-refresh is a hint that checkout finished in the shop, never payment proof and never a start. */
type KaufStand = {
    zeichen?: number | undefined;
    tarif?: string | undefined;
    documentFlatGuthaben?: number | undefined;
    /** GET /session `paket_zeichen`; Zeichenpakete do not raise the monthly tariff rest. */
    paketZeichen?: number | undefined;
};

type DocumentFlatAngebot = {
    caseId: string;
    /** Verfügbares Document-Flat-Guthaben nach dem Kauf. */
    guthaben: number;
    noticeTs: number;
    /** Mehr als eine Flat im Guthaben – Hinweis auf Rest nach Aktivierung. */
    mehrereImGuthaben: boolean;
};
type FlatAngebotPruefung = {
    verbuchungBooked: boolean;
    flatPopup?: boolean | undefined;
    pending?: PendingAktion | undefined;
    caseStatus?: DocumentFlatStatus | undefined;
    guthabenNachKauf: number;
    baseline?: KaufStand | undefined;
    noticeTs?: number | undefined;
    bereitsAngebotenTs?: number | undefined;
};
declare function optionEnthaeltDocumentFlat(option: {
    positionen: {
        produkt: {
            key: string;
        };
    }[];
}): boolean;
/** Reine Entscheidungslogik für das Nach-Kauf-Popup; kein Auto-Start, kein API-Zugriff. */
declare function pruefeDocumentFlatAngebot(input: FlatAngebotPruefung): DocumentFlatAngebot | null;

type KaufVerbuchung = "idle" | "pending" | "booked" | "timeout";
/** A return marker is a refresh hint, never proof of payment or permission to start. */
declare function useKaufRueckkehr(opts?: {
    onRueckkehr?: (aktion?: string) => void;
    showToast?: boolean | undefined;
}): {
    aktion: string | undefined;
    verbuchung: KaufVerbuchung;
    flatAngebot: DocumentFlatAngebot | null;
    dismissFlatAngebot: () => void;
};
/**
 * Popup beim (späteren) Öffnen des Auftrags, aus dem die Document-Flat gekauft wurde: Checkout-Tab geschlossen,
 * Rückkehr-Seite nie erreicht oder Kauf in anderem Fenster. Vorgemerkt wird beim Kaufstart (Pending, localStorage, bis zu 7 Tage);
 * angeboten wird nur, wenn das Guthaben seitdem gestiegen ist und der Auftrag noch nicht aktiviert ist. Startet nie eine Aktion.
 */
declare function useDocumentFlatAngebotForCase(caseId?: string | undefined): {
    flatAngebot: DocumentFlatAngebot | null;
    dismissFlatAngebot: () => void;
};

type DocumentFlatAktivierenDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    caseId: string;
    mode: "nach-kauf" | "manuell";
    guthaben?: number | undefined;
    mehrereImGuthaben?: boolean | undefined;
    onActivate: () => Promise<DocumentFlatActivationResult | unknown>;
    onAfterActivate?: (() => void | Promise<unknown>) | undefined;
    onSpaeter?: (() => void) | undefined;
};
/** Document-Flat einem Auftrag zuweisen – nach Kauf oder manuell im Organizer. Startet keine Aktion. */
declare function DocumentFlatAktivierenDialog({ open, onOpenChange, caseId, mode, guthaben, mehrereImGuthaben, onActivate, onAfterActivate, onSpaeter, }: DocumentFlatAktivierenDialogProps): react.JSX.Element;

type KaufRueckkehrPageProps = {
    /** Vom Adapter: Link zum Auftrag, wenn der Schließen-Tab fehlschlägt. */
    auftragHref?: ((caseId: string) => string | undefined) | undefined;
};
/** Auftrag der Kauf-Rückkehr: sgo_case aus der URL, sonst die Vormerkung vom Kaufstart (localStorage, auch aus anderem Tab). */
declare function kaufRueckkehrFallId(): string | undefined;
/** Host-Route `/kauf-rueckkehr`: weckt die App per BroadcastChannel und schließt den Checkout-Tab. */
declare function KaufRueckkehrPage({ auftragHref }: KaufRueckkehrPageProps): react.JSX.Element;

declare function validCaseId(caseId?: string | null): string | undefined;

declare function evaluateDocumentFlatAngebot(opts: {
    adapter: KaufDialogAdapter;
    baseline: KaufStand;
    noticeTs?: number | undefined;
    showAlreadyActiveToast?: boolean | undefined;
}): Promise<DocumentFlatAngebot | null>;

declare const KAUF_CHANNEL: string;
declare const KAUF_STORAGE_KEY: string;
declare const KAUF_MESSAGE_TYPE: string;
type KaufRueckkehrNotice = {
    ts: number;
    aktion?: string;
    type?: string;
};
declare function kaufRueckkehrHref(origin: string, aktion?: string, caseId?: string): string | undefined;
declare function announceKaufRueckkehr(aktion?: string): KaufRueckkehrNotice;
declare function subscribeKaufRueckkehr(onNotice: (notice: KaufRueckkehrNotice) => void): () => void;
/** Script-opened checkout tabs can close themselves; otherwise the reader closes the window. */
declare function closeCheckoutTab(): boolean;

type ConsentState = {
    statistik: boolean;
    marketing: boolean;
    zeitpunkt: string;
    version: number;
};
type Consent = "1" | "0" | null;
declare const STORAGE_KEY: string;
declare const CONSENT_EVENT: string;
declare const CONSENT_OPEN_EVENT: string;
declare const LEGACY_CONSENT_KEY = "matomo_consent";
declare const LEGACY_CONSENT_COOKIE = "matomo_consent";
declare function privacySignal(): boolean;
declare function withConsentQuery(href: string, state?: ConsentState | null): string;
declare function ladeConsent(): ConsentState | null;
declare function speichereConsent(auswahl: {
    statistik: boolean;
    marketing?: boolean;
}, trustedOrigins?: readonly string[]): ConsentState;
/** Binary helper used by older Gutachten surfaces. */
declare function readConsent(): Consent;
declare function writeConsent(v: "1" | "0"): void;

type MatomoConfig = {
    script_url?: string;
    tracker_url?: string;
    tracker_host?: string;
    site_id?: number | string;
    url?: string;
    cookie_domain?: string;
    domains?: string[];
    cross_domain?: boolean;
    heatmap?: boolean;
};
type TrackingOptions = {
    matomo?: MatomoConfig | undefined;
    userId?: string | null | undefined;
    skipHosts?: ((hostname: string) => boolean) | undefined;
    trustedOrigins?: readonly string[] | undefined;
    enabled?: boolean | undefined;
};
declare global {
    interface Window {
        _paq?: unknown[][];
        shellMatomo?: {
            trackEvent: typeof trackEvent;
            trackFunnel: typeof trackFunnel;
            trackFunnelOnce: typeof trackFunnelOnce;
            trackPage: typeof trackPage;
        };
    }
}
declare function defaultSkipHosts(hostname: string): boolean;
declare function loadMatomo(cfg?: MatomoConfig, userId?: string | null, skipHosts?: typeof defaultSkipHosts, enabled?: boolean): void;
declare function applyTrackingConsent(opts?: TrackingOptions): void;
declare function trackPage(url: string, title: string): void;
declare function trackEvent(category: string, action: string, name?: string, value?: number): void;
declare function trackFunnel(action: string, name?: string, value?: number): void;
declare function trackFunnelOnce(action: string, name?: string, value?: number): void;

/** Banner stays through the click that dismisses it, so that click cannot land on a link underneath. */
declare const CONSENT_DISMISS_HOLD_MS = 450;
/** Above typical preview badges (`z-index: 1000000`). */
declare const CONSENT_BANNER_CLASS = "no-print pointer-events-auto fixed inset-x-3 bottom-3 z-[1000001] md:inset-x-auto md:left-5 md:bottom-5 md:max-w-md";
declare function ConsentBanner({ matomo, userId, skipHosts, trustedOrigins, privacyHref, PrivacyLink, onPageHref, sprache, }: TrackingOptions & {
    sprache?: KontoSprache | undefined;
    privacyHref?: string;
    PrivacyLink?: (props: {
        href: string;
        children: ReactNode;
    }) => ReactNode;
    onPageHref?: string;
}): react.JSX.Element | null;
declare function trackProdukteOnce(pathname: string): void;

/** SM-138: one language choice across the website, the hub app and all apps (cookie shared on the host's cookie domain). */
declare const SPRACH_COOKIE = "sgo_lang";
declare const SPRACH_EVENT = "sgo-sprache";
declare const SPRACH_OPTIONEN: readonly KontoSprache[];
declare function alsSprache(v: unknown): KontoSprache | null;
/**
 * Cookie domain: the host's consent cookie domain(s) from ShellConfig (`consent.cookieDomain(s)`, e.g. ".example.com"
 * or "*.example.com") when the current host belongs to it, otherwise host-only (previews, other domains).
 */
declare function sprachCookieDomain(hostname: string, domains?: readonly string[]): string;
declare function sprachCookieString(lang: KontoSprache, hostname: string, domains?: readonly string[]): string;
declare function leseSprachCookie(cookie?: string): KontoSprache | null;
declare function schreibeSprachCookie(lang: KontoSprache): void;
/** ?sgo_lang=xx on any host: adopt it into the cookie and drop only that param from the address bar. */
declare function uebernimmSprachParam(): KontoSprache | null;
declare function browserSprache(): KontoSprache | null;
/** Account language from a /session body: `ui_locale` (resolved account language from the host backend). */
declare function kontoSpracheAusSession(body: unknown): KontoSprache | null;
/**
 * Header switch: writes the cookie (and the host storage key), tells the host app via window event "sgo-sprache"
 * and, when logged in, saves the account language (POST ui-locale). Errors never block the UI.
 */
declare function waehleSprache(lang: KontoSprache, opts?: {
    storageKey?: string;
    speichern?: ((locale: string) => Promise<unknown>) | undefined;
}): Promise<void>;

export { APP_KATALOG, APP_KATALOG_GRUPPEN, AppGlyph, type AppId, AppWechseln, type AppWechselnVerfuegbar, type AuftragKontext, CONSENT_BANNER_CLASS, CONSENT_DISMISS_HOLD_MS, CONSENT_EVENT, CONSENT_OPEN_EVENT, type Consent, ConsentBanner, DEFAULT_ENDPOINTS, DEFAULT_ENV_PARAM, DEFAULT_STORAGE_KEYS, DocumentFlatAktivierenDialog, type DocumentFlatAktivierenDialogProps, type DocumentFlatAngebot, type DocumentFlatKonto, type DocumentFlatStatus, type EnvBoundUrl, FAHRPLAN_TIMEOUT_MS, type FahrplanDokument, type FahrplanEtappe, type FahrplanFetch, type FahrplanLink, FahrplanPanel, type FahrplanSchritt, type FahrplanStatus, type FahrplanVerfuegbar, Hauptmenue, type HauptmenueAuth, type HauptmenueProps, KAUF_CHANNEL, KAUF_MESSAGE_TYPE, KAUF_STORAGE_KEY, type KatalogEintrag, type KatalogGruppe, type KatalogGruppeId, type KaufAktion, KaufBestandProvider, KaufDialog, type KaufDialogAdapter, type KaufDialogProps, KaufDialogProvider, KaufRueckkehrPage, type KaufRueckkehrPageProps, KontoDropdown, type KontoSprache, type KontoStand, LEGACY_CONSENT_COOKIE, LEGACY_CONSENT_KEY, type LinkFn, type LinkProps$1 as LinkProps, type MatomoConfig, type MenueAppGruppe, type NavKey, type NeuesManuskript, PaketKaufDialog, type PaketKaufDialogProps, type ResolvedShellApp, type ResolvedShellConfig, type ResolvedShellUrls, SPRACH_COOKIE, SPRACH_EVENT, SPRACH_OPTIONEN, STORAGE_KEY, type ShellApi, type ShellApp, type ShellBrand, type ShellConfig, type ShellConsent, type ShellContextValue, type ShellEndpoints, type ShellEnv, ShellProvider, type ShellStorageKeys, type ShellUrls, SprachUmschalter, TANK_FEHLER_HINT, TANK_KEIN_TARIF_HINT, TANK_LEER_HINT, type TankStatus, type Tarif, TarifTank, type UrlConfig, alsSprache, announceKaufRueckkehr, appDeepLink, applyKatalog, applyKatalogApps, applyKatalogToFahrplan, applyTrackingConsent, browserSprache, catalog, closeCheckoutTab, cn, createKaufDialogAdapter, defaultPreviewHost, documentFlatInput, evaluateDocumentFlatAngebot, fahrplanEtappeName, fahrplanHinweis, fahrplanPfad, fahrplanSchrittName, fahrplanZielHref, fahrplanZielName, findApp, fmtZeichen, gutachtenZuKurzText, guthabenNavHref, guthabenNavLabel, guthabenStandKurz, hatAktivenTarif, hatKontoZahlen, homepageMitSprache, homepageUrl, istAppWechselnVerfuegbar, istFahrplanVerfuegbar, kassenUrl, katalogApps, katalogEintrag, kaufBestandFromSession, kaufNavClick, kaufRueckkehrFallId, kaufRueckkehrHref, kontoKaufLabel, kontoSpracheAusSession, kontoTankTooltip, kontoTankView, ladeConsent, leseSprachCookie, loadMatomo, menueAppGruppen, menueApps, mitSgoReturn, navOrder, normalizeDocumentFlatStatus, oeffneCheckoutTab, oeffneKasse, openHomepage, optionEnthaeltDocumentFlat, organizerUploadUrl, parseFahrplan, privacySignal, pruefeDocumentFlatAngebot, readConsent, readDocumentFlatKonto, readKontoStand, readKontoTarif, resolveAppHref, resolveApps, resolveEnvUrl, resolveShellConfig, resolveShellEnv, rueckkehrUrl, schreibeSprachCookie, sessionEndpointUrl, speichereConsent, sprachCookieDomain, sprachCookieString, statusLabel, subscribeKaufRueckkehr, tankPercent, tankTooltip, trackEvent, trackFunnel, trackFunnelOnce, trackPage, trackProdukteOnce, uebernimmSprachParam, uiSprache, useDocumentFlatAngebotForCase, useFallDocumentFlat, useFallDocumentFlatStatus, useKaufBestandActions, useKaufDialogAdapter, useKaufRueckkehr, useOptionalShell, useShell, validCaseId, waehleSprache, withConsentQuery, writeConsent };
