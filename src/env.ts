export type ShellEnv = "preview" | "live";

export const DEFAULT_ENV_PARAM = "shell_env";

export type ResolveShellEnvInput = {
  hostname?: string;
  search?: string;
  storedMode?: string | null;
  isPreviewHost?: (hostname: string) => boolean;
  extraPreviewHosts?: readonly string[];
  envParam?: string;
};

/** Tight default: localhost, loopback, *.local/*.localhost/*.test, and `{id}-preview` as the first DNS label. */
export function defaultPreviewHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h === "::1") return true;
  if (/\.(local|localhost|test)$/.test(h)) return true;
  const label = h.split(".")[0] ?? "";
  return label.endsWith("-preview");
}

export function parseShellEnvToken(raw: string | null | undefined): ShellEnv | undefined {
  if (raw == null) return undefined;
  const v = raw.trim().toLowerCase();
  if (v === "preview") return "preview";
  if (v === "prod" || v === "live") return "live";
  return undefined;
}

function queryToken(search: string | undefined, envParam: string): string | null {
  if (!search) return null;
  try {
    const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
    return params.get(envParam);
  } catch {
    return null;
  }
}

/**
 * Pure env resolution. SSR / missing hostname defaults to `live`.
 * Query (`envParam`, default `shell_env`) and stored mode override the host rule.
 * Hosts pass `isPreviewHost` plus optional `extraPreviewHosts` (explicit stage slugs).
 */
export function resolveShellEnv(input: ResolveShellEnvInput = {}): ShellEnv {
  const envParam = input.envParam ?? DEFAULT_ENV_PARAM;
  const fromQuery = parseShellEnvToken(queryToken(input.search, envParam));
  if (fromQuery) return fromQuery;
  const fromStored = parseShellEnvToken(input.storedMode);
  if (fromStored) return fromStored;
  const hostname = input.hostname?.trim();
  if (!hostname) return "live";
  const h = hostname.toLowerCase();
  if (input.extraPreviewHosts?.some((host) => host.toLowerCase() === h)) return "preview";
  const isPreview = input.isPreviewHost ?? defaultPreviewHost;
  if (isPreview(hostname) || isPreview(h)) return "preview";
  return "live";
}

export type EnvBoundUrl = string | { preview?: string; live?: string };

function trimmed(value: string | undefined): string | undefined {
  const v = value?.trim();
  return v ? v : undefined;
}

/** String applies to both modes. Object form has no silent fallback to the other mode. */
export function resolveEnvUrl(value: EnvBoundUrl | undefined, env: ShellEnv): string | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") return trimmed(value);
  return env === "preview" ? trimmed(value.preview) : trimmed(value.live);
}

export type AppHrefFields = {
  href?: string;
  previewHref?: string;
  liveHref?: string;
};

/**
 * `href` (1.0.x) applies to both modes. In live mode a missing `liveHref` does not fall back to `previewHref`.
 */
export function resolveAppHref(app: AppHrefFields, env: ShellEnv): string | undefined {
  const shared = trimmed(app.href);
  if (env === "preview") return trimmed(app.previewHref) ?? shared;
  return trimmed(app.liveHref) ?? shared;
}
