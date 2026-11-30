import type { ComponentProps, ReactNode } from "react";

export type AppId = string;

export type AuftragKontext = {
  auftrag?: string | null | undefined;
  ausgabe?: string | null | undefined;
};

export type ShellApp = {
  id: AppId;
  label: string;
  href: string;
  claim?: string;
  icon?: string | ReactNode;
  optional?: boolean;
  deepLink?: (ctx: AuftragKontext) => string;
};

export type ShellBrand = {
  name: string;
  wordmark: string;
  logo?: ReactNode | string;
};

export type ShellUrls = {
  kontoHref: string;
  shopHref: string;
  loginHref: string;
  preiseHref: string;
  homepage?: string;
  homepageTab?: string;
  organizerHref?: string;
  uploadHref?: string;
  /** Hostname whose Woo catalog uses `wooIdStage`. Hosts pass this; the package has no built-in shop hosts. */
  shopStageHostname?: string;
};

export type ShellApi = <T>(path: string, init?: RequestInit) => Promise<T>;

export type ShellEndpoints = {
  session: string;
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
  link?: LinkFn;
  previewHost?: (hostname: string) => boolean;
};

export type ResolvedShellConfig = {
  brand: ShellBrand;
  apps: ShellApp[];
  aktuelleApp: AppId;
  urls: Required<Pick<ShellUrls, "kontoHref" | "shopHref" | "loginHref" | "preiseHref">> & ShellUrls;
  api: ShellApi;
  endpoints: ShellEndpoints;
  storageKeys: ShellStorageKeys;
  consent: Required<Pick<ShellConsent, "enabled">> & ShellConsent;
  onLogout?: () => void;
  onKaufHref?: (href: string) => boolean;
  link?: LinkFn;
  previewHost: (hostname: string) => boolean;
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
};

export const DEFAULT_ENDPOINTS: ShellEndpoints = {
  session: "/session",
  fahrplan: (id) => `/faelle/${encodeURIComponent(id)}/prozess`,
};

export function defaultPreviewHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === "localhost" || h === "127.0.0.1" || /\.(local|localhost|test)$/.test(h);
}

export function resolveShellConfig(config: ShellConfig): ResolvedShellConfig {
  return {
    brand: config.brand,
    apps: config.apps ?? [],
    aktuelleApp: config.aktuelleApp ?? "",
    urls: { ...config.urls },
    api: config.api,
    endpoints: {
      session: config.endpoints?.session ?? DEFAULT_ENDPOINTS.session,
      fahrplan: config.endpoints?.fahrplan ?? DEFAULT_ENDPOINTS.fahrplan,
    },
    storageKeys: { ...DEFAULT_STORAGE_KEYS, ...config.storageKeys },
    consent: { enabled: false, ...config.consent },
    onLogout: config.onLogout,
    onKaufHref: config.onKaufHref,
    link: config.link,
    previewHost: config.previewHost ?? defaultPreviewHost,
  };
}
