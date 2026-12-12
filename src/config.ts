import type { ComponentProps, ReactNode } from "react";
import {
  DEFAULT_ENV_PARAM,
  defaultPreviewHost,
  resolveAppHref,
  resolveEnvUrl,
  resolveShellEnv,
  type EnvBoundUrl,
  type ShellEnv,
} from "./env";

export type { EnvBoundUrl, ShellEnv } from "./env";
export { DEFAULT_ENV_PARAM, defaultPreviewHost, resolveAppHref, resolveEnvUrl, resolveShellEnv } from "./env";

export type AppId = string;

export type AuftragKontext = {
  auftrag?: string | null | undefined;
  ausgabe?: string | null | undefined;
  /**
   * When `false`, the Fahrplan nav item is omitted even if `auftrag` is set.
   * When `true`, it is shown. When omitted, the shell shows Fahrplan iff `auftrag` is non-empty.
   */
  fahrplan?: boolean | null | undefined;
};

export type ShellApp = {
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

export type ResolvedShellApp = ShellApp & { href: string };

export type ShellBrand = {
  name: string;
  wordmark: string;
  logo?: ReactNode | string;
};

export type ShellUrls = {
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

export type ResolvedShellUrls = {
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

export type ShellApi = <T>(path: string, init?: RequestInit) => Promise<T>;

export type ShellEndpoints = {
  session: string;
  /** SM-138: POST {locale} saves the account language (scribigo-partner/v1/ui-locale). */
  uiLocale: string;
  fahrplan: (id: string) => string;
};

export type ShellStorageKeys = {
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

export type ShellConsent = {
  enabled?: boolean;
  matomoSiteId?: string | number;
  matomoUrl?: string;
  origins?: readonly string[];
  skipHosts?: (hostname: string) => boolean;
  cookieDomain?: string;
  cookieDomains?: readonly string[];
};

export type LinkProps = ComponentProps<"a"> & { app?: string; caseId?: string };
export type LinkFn = (props: LinkProps) => ReactNode;

export type ShellConfig = {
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

export type ResolvedShellConfig = {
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

export const DEFAULT_STORAGE_KEYS: ShellStorageKeys = {
  lang: "shell:lang",
  consent: "shell:consent",
  consentEvent: "shell:consent-change",
  consentOpenEvent: "shell:consent-open",
  consentMessageType: "shell:consent",
  consentQuery: "shell_consent",
  consentMigrated: "shell:consent-cmplz-migrated",
  matomoOptout: "shell:matomo-optout",
  matomoOptoutEvent: "shell:matomo-optout-change",
  matomoTest: "shell:matomo-test",
  matomoTestQuery: "shell_matomo_test",
  kaufChannel: "shell:kauf",
  kaufStorage: "shell:kauf-rueckkehr",
  kaufMessageType: "shell:kauf-rueckkehr",
  kaufStand: "shell:kauf-stand",
  pendingAktion: "shell:pending-aktion",
  simZeichen: "shell:sim_zeichen",
  simKauf: "shell:sim_kauf",
  envMode: "shell:env",
};

export const DEFAULT_ENDPOINTS: ShellEndpoints = {
  session: "/session",
  uiLocale: "/ui-locale",
  fahrplan: (id) => `/faelle/${encodeURIComponent(id)}/prozess`,
};

/** Appends `?auftrag=` (or `&auftrag=`) when the host has an order context for GET /session. */
export function sessionEndpointUrl(sessionPath: string, auftrag?: string | null): string {
  const id = (auftrag ?? "").trim();
  if (!id) return sessionPath;
  const sep = sessionPath.includes("?") ? "&" : "?";
  return `${sessionPath}${sep}auftrag=${encodeURIComponent(id)}`;
}

function requiredUrl(value: EnvBoundUrl | undefined, env: ShellEnv): string {
  return resolveEnvUrl(value, env) ?? "";
}

function optionalUrl(value: EnvBoundUrl | undefined, env: ShellEnv): string | undefined {
  return resolveEnvUrl(value, env);
}

export function resolveApps(apps: readonly ShellApp[] | undefined, env: ShellEnv): ResolvedShellApp[] {
  const out: ResolvedShellApp[] = [];
  for (const app of apps ?? []) {
    const href = resolveAppHref(app, env);
    if (!href) continue;
    out.push({ ...app, href });
  }
  return out;
}

function resolveUrls(urls: ShellUrls, env: ShellEnv): ResolvedShellUrls {
  const homepage = optionalUrl(urls.homepage, env);
  const organizerHref = optionalUrl(urls.organizerHref, env);
  const uploadHref = optionalUrl(urls.uploadHref, env);
  return {
    kontoHref: requiredUrl(urls.kontoHref, env),
    shopHref: requiredUrl(urls.shopHref, env),
    loginHref: requiredUrl(urls.loginHref, env),
    preiseHref: requiredUrl(urls.preiseHref, env),
    homepageTab: urls.homepageTab,
    shopStageHostname: urls.shopStageHostname,
    ...(homepage ? { homepage } : {}),
    ...(organizerHref ? { organizerHref } : {}),
    ...(uploadHref ? { uploadHref } : {}),
  };
}

function browserEnvInput(config: ShellConfig): { hostname?: string; search?: string; storedMode?: string | null } {
  if (typeof window === "undefined") return {};
  let storedMode: string | null | undefined;
  try {
    const key = config.storageKeys?.envMode ?? DEFAULT_STORAGE_KEYS.envMode;
    storedMode = window.localStorage?.getItem(key) ?? null;
  } catch {
    storedMode = undefined;
  }
  return {
    hostname: window.location?.hostname,
    search: window.location?.search,
    storedMode,
  };
}

export function resolveShellConfig(config: ShellConfig): ResolvedShellConfig {
  const previewHost = config.previewHost ?? defaultPreviewHost;
  const extraPreviewHosts = config.extraPreviewHosts ?? [];
  const envParam = config.envParam ?? DEFAULT_ENV_PARAM;
  const env =
    config.env ??
    resolveShellEnv({
      ...browserEnvInput(config),
      isPreviewHost: previewHost,
      extraPreviewHosts,
      envParam,
    });
  return {
    brand: config.brand,
    apps: resolveApps(config.apps, env),
    aktuelleApp: config.aktuelleApp ?? "",
    urls: resolveUrls(config.urls, env),
    api: config.api,
    endpoints: {
      session: config.endpoints?.session ?? DEFAULT_ENDPOINTS.session,
      uiLocale: config.endpoints?.uiLocale ?? DEFAULT_ENDPOINTS.uiLocale,
      fahrplan: config.endpoints?.fahrplan ?? DEFAULT_ENDPOINTS.fahrplan,
    },
    storageKeys: { ...DEFAULT_STORAGE_KEYS, ...config.storageKeys },
    consent: { enabled: false, ...config.consent },
    onLogout: config.onLogout,
    onKaufHref: config.onKaufHref,
    onFahrplan: config.onFahrplan,
    fahrplanVerfuegbar: config.fahrplanVerfuegbar,
    appWechselnVerfuegbar: config.appWechselnVerfuegbar,
    link: config.link,
    previewHost,
    extraPreviewHosts,
    envParam,
    env,
  };
}
