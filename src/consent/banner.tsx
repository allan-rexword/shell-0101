import { shellTexte } from "../i18n/shell-texte";
import type { KontoSprache } from "../hauptmenue/konto-stand";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "../ui/button";
import {
  applyTrackingConsent,
  listenConsentMessages,
  loadMatomo,
  trackFunnelOnce,
  trackPage,
  type TrackingOptions,
} from "./matomo";
import { keys } from "../runtime";
import {
  CONSENT_OPEN_EVENT,
  ladeConsent,
  privacySignal,
  speichereConsent,
} from "./storage";

export { CONSENT_OPEN_EVENT };
/** Banner stays through the click that dismisses it, so that click cannot land on a link underneath. */
export const CONSENT_DISMISS_HOLD_MS = 450;
/** Above typical preview badges (`z-index: 1000000`). */
export const CONSENT_BANNER_CLASS =
  "no-print pointer-events-auto fixed inset-x-3 bottom-3 z-[1000001] md:inset-x-auto md:left-5 md:bottom-5 md:max-w-md";

export function ConsentBanner({
  matomo,
  userId,
  skipHosts,
  trustedOrigins,
  privacyHref = "/datenschutz",
  PrivacyLink,
  onPageHref,
  sprache = "de",
}: TrackingOptions & {
  sprache?: KontoSprache | undefined;
  privacyHref?: string;
  PrivacyLink?: (props: { href: string; children: ReactNode }) => ReactNode;
  onPageHref?: string;
}) {
  const texte = shellTexte(sprache);
  const [beforePrivacy, afterPrivacy] = texte.consentText.split("{privacy}");
  const [show, setShow] = useState(false);
  const first = useRef(true);
  const decided = useRef(false);
  const opts: TrackingOptions = {};
  if (matomo) opts.matomo = matomo;
  if (userId != null) opts.userId = userId;
  if (skipHosts) opts.skipHosts = skipHosts;
  if (trustedOrigins) opts.trustedOrigins = trustedOrigins;

  useEffect(() => {
    applyTrackingConsent(opts);
    return listenConsentMessages(opts);
  }, [matomo, userId, skipHosts, trustedOrigins]);

  useEffect(() => {
    if (privacySignal()) {
      setShow(false);
      return;
    }
    setShow(ladeConsent() === null);
  }, []);

  useEffect(() => {
    const open = () => {
      decided.current = false;
      setShow(true);
    };
    window.addEventListener(keys().consentOpenEvent, open);
    return () => window.removeEventListener(keys().consentOpenEvent, open);
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (typeof window !== "undefined") trackPage(window.location.href, document.title);
  }, [onPageHref]);

  if (!show) return null;
  const decide = (statistik: boolean) => {
    if (decided.current) return;
    decided.current = true;
    speichereConsent({ statistik, marketing: false }, trustedOrigins ?? []);
    loadMatomo(matomo, userId, skipHosts);
    window.setTimeout(() => setShow(false), CONSENT_DISMISS_HOLD_MS);
  };
  const privacy = PrivacyLink ? (
    <PrivacyLink href={privacyHref}>{texte.privacy}</PrivacyLink>
  ) : (
    <a href={privacyHref} className="text-primary-text underline underline-offset-2">
      {texte.privacy}
    </a>
  );
  return (
    <div
      role="dialog"
      aria-label={texte.consentAria}
      className={CONSENT_BANNER_CLASS}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div className="rounded-lg border border-border bg-card p-5 shadow-editorial">
        <p className="text-sm text-muted-foreground">
          {beforePrivacy}{privacy}{afterPrivacy}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            className="relative z-10 rounded-md"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              decide(false);
            }}
          >
            {texte.ablehnen}
          </Button>
          <Button
            type="button"
            className="relative z-10 rounded-md"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              decide(true);
            }}
          >
            {texte.akzeptieren}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function trackProdukteOnce(pathname: string) {
  if (pathname.startsWith("/produkte")) trackFunnelOnce("view_produkte", pathname);
}
