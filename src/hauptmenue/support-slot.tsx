import { useEffect } from "react";

/**
 * Support entry in the main menu (desktop nav + mobile header).
 *
 * The shell only renders empty mount points. The host brand's shared support
 * widget is loaded at runtime from the same directory as the shared
 * `/theme/v1/` stylesheet that hosts already link, so the package itself stays
 * brand-neutral and needs no host code change. Without that stylesheet nothing
 * is loaded and the mount points stay empty (and invisible).
 */
export const SUPPORT_LOADER_FILE = "shell-support.js";
export const SUPPORT_LOADER_VERSION = "20261225-auth2";
export const SUPPORT_LOADER_ATTR = "data-shell-support-loader";

export function supportLoaderUrl(doc: Document): string | null {
  const links = Array.from(doc.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"][href]'));
  for (const link of links) {
    let url: URL;
    try {
      url = new URL(link.href, doc.baseURI);
    } catch {
      continue;
    }
    if (!/\/theme\/v1\/[^/]+$/.test(url.pathname)) continue;
    const loader = new URL(SUPPORT_LOADER_FILE, url);
    loader.searchParams.set("v", SUPPORT_LOADER_VERSION);
    return loader.href;
  }
  return null;
}

export function useSupportLoader(): void {
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (document.querySelector(`script[${SUPPORT_LOADER_ATTR}]`)) return;
    const src = supportLoaderUrl(document);
    if (!src) return;
    const script = document.createElement("script");
    script.src = src;
    script.defer = true;
    script.setAttribute(SUPPORT_LOADER_ATTR, "");
    document.head.appendChild(script);
  }, []);
}

export function SupportSlot({ platz }: { platz: "desktop" | "mobile" }) {
  return <span className="sh-support-slot" data-shell-support-slot={platz} data-sh-support="" />;
}
