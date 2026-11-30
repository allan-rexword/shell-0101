import type { ResolvedShellConfig, ShellStorageKeys } from "./config";
import { DEFAULT_STORAGE_KEYS } from "./config";

let current: ResolvedShellConfig | null = null;

export function setResolvedShellConfig(config: ResolvedShellConfig | null): void {
  current = config;
}

export function getResolvedShellConfig(): ResolvedShellConfig | null {
  return current;
}

export function keys(): ShellStorageKeys {
  return current?.storageKeys ?? DEFAULT_STORAGE_KEYS;
}

export function shopStageHostname(): string | undefined {
  return current?.urls.shopStageHostname;
}

export function consentOrigins(): readonly string[] {
  return current?.consent.origins ?? [];
}

export function consentEnabled(): boolean {
  return current?.consent.enabled === true;
}

export function matomoUrl(): string | undefined {
  return current?.consent.matomoUrl;
}

export function matomoSiteId(): string | number | undefined {
  return current?.consent.matomoSiteId;
}

export function cookieDomain(): string | undefined {
  return current?.consent.cookieDomain;
}

export function cookieDomains(): readonly string[] {
  return current?.consent.cookieDomains ?? [];
}

export function skipHosts(): ((hostname: string) => boolean) | undefined {
  return current?.consent.skipHosts;
}

export function isPreviewHostname(hostname: string): boolean {
  return (current?.previewHost ?? ((h: string) => h === "localhost" || h === "127.0.0.1"))(hostname);
}
