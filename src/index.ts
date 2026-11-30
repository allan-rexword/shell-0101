export { ShellProvider, useShell, useOptionalShell, type ShellContextValue } from "./provider";
export type {
  AppId,
  AuftragKontext,
  LinkFn,
  LinkProps,
  ResolvedShellConfig,
  ShellApi,
  ShellApp,
  ShellBrand,
  ShellConfig,
  ShellConsent,
  ShellEndpoints,
  ShellStorageKeys,
  ShellUrls,
} from "./config";
export { DEFAULT_ENDPOINTS, DEFAULT_STORAGE_KEYS, resolveShellConfig } from "./config";
export { cn } from "./lib/cn";

export {
  Hauptmenue,
  AppWechseln,
  AppGlyph,
  KontoDropdown,
  TarifTank,
  catalog,
  menueApps,
  navOrder,
  findApp,
  appDeepLink,
  homepageUrl,
  openHomepage,
  organizerUploadUrl,
  fmtZeichen,
  guthabenNavHref,
  guthabenNavLabel,
  hatAktivenTarif,
  hatKontoZahlen,
  kontoKaufLabel,
  kontoTankTooltip,
  kontoTankView,
  kaufNavClick,
  readKontoStand,
  readKontoTarif,
  tankPercent,
  tankTooltip,
  uiSprache,
  TANK_FEHLER_HINT,
  TANK_KEIN_TARIF_HINT,
  TANK_LEER_HINT,
  type HauptmenueAuth,
  type HauptmenueProps,
  type NeuesManuskript,
  type KontoSprache,
  type KontoStand,
  type Tarif,
  type TankStatus,
  type NavKey,
  type UrlConfig,
} from "./hauptmenue";

export { FahrplanPanel, FAHRPLAN_TIMEOUT_MS, fahrplanPfad, parseFahrplan, statusLabel } from "./fahrplan";
export type { FahrplanDokument, FahrplanEtappe, FahrplanFetch, FahrplanLink, FahrplanSchritt, FahrplanStatus } from "./fahrplan";

export {
  KaufDialog,
  PaketKaufDialog,
  useKaufRueckkehr,
  kassenUrl,
  mitSgoReturn,
  oeffneKasse,
  oeffneCheckoutTab,
} from "./kaufdialog";
export type { KaufDialogProps, PaketKaufDialogProps, KaufAktion } from "./kaufdialog";

export {
  ConsentBanner,
  applyTrackingConsent,
  loadMatomo,
  ladeConsent,
  speichereConsent,
  readConsent,
  writeConsent,
} from "./consent";
