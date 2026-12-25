import { shellTexte } from "../i18n/shell-texte";
import { type ReactNode } from "react";
import { SupportSlot, useSupportLoader } from "./support-slot";
import { Menu } from "lucide-react";
import { Button } from "../ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "../ui/sheet";
import { cn } from "../lib/cn";
import type { AppId, AuftragKontext, LinkFn, ShellApp } from "../config";
import { useOptionalShell } from "../provider";
import {
  istAppWechselnVerfuegbar,
  istFahrplanVerfuegbar,
  navOrder,
  type AppWechselnVerfuegbar,
  type FahrplanVerfuegbar,
} from "./apps";
import { AppWechseln } from "./AppWechseln";
import { KontoDropdown, kaufNavClick, type KontoSprache, type KontoStand, type Tarif, type TankStatus } from "./KontoMenu";
import { appDeepLink, homepageUrl, openHomepage, organizerUploadUrl, type UrlConfig } from "./urls";

const navCls =
  "shrink-0 whitespace-nowrap text-sm font-semibold text-ink-foreground transition-colors duration-200 hover:text-primary";

export type NeuesManuskript =
  | { mode: "upload"; onClick: () => void; onPdfUpload?: () => void }
  | { mode: "organizer"; returnHref?: string; onPdfUpload?: () => void };

export type HauptmenueAuth = "loading" | "user" | "guest";

export type HauptmenueProps = {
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

export function Hauptmenue(props: HauptmenueProps = {}) {
  const shell = useOptionalShell();
  const cfg = shell?.config;
  const aktuelleApp = props.aktuelleApp ?? cfg?.aktuelleApp ?? "";
  const auth = props.auth ?? shell?.auth ?? "guest";
  const kontext = props.kontext ?? {};
  const urls = props.urls ?? {};
  const wordmark = props.wordmark ?? cfg?.brand.wordmark ?? "";
  const brandName = props.brandName ?? cfg?.brand.name ?? wordmark;
  const logo = props.logo ?? cfg?.brand.logo;
  const logoSrc = props.logoSrc ?? (typeof logo === "string" ? logo : undefined);
  const hostLink = props.link ?? cfg?.link;
  const Link = hostLink ?? (({ app: _app, caseId: _caseId, ...linkProps }) => <a {...linkProps} />);
  const onFahrplan = props.onFahrplan ?? cfg?.onFahrplan ?? (() => {});
  const fahrplanVerfuegbar = props.fahrplanVerfuegbar ?? cfg?.fahrplanVerfuegbar;
  const fahrplanSichtbar = istFahrplanVerfuegbar(kontext, fahrplanVerfuegbar);
  const appWechselnVerfuegbar = props.appWechselnVerfuegbar ?? cfg?.appWechselnVerfuegbar;
  const appWechselnSichtbar = istAppWechselnVerfuegbar(aktuelleApp, kontext, appWechselnVerfuegbar);
  const kontoHref = props.kontoHref ?? cfg?.urls.kontoHref ?? "#";
  const shopHref = props.shopHref ?? cfg?.urls.shopHref ?? "#";
  const loginHref = props.loginHref ?? cfg?.urls.loginHref ?? "#";
  const preiseHref = props.preiseHref ?? cfg?.urls.preiseHref ?? "#";
  const tarif = props.tarif !== undefined ? props.tarif : (shell?.tarif ?? null);
  const konto = props.konto ?? shell?.konto;
  const tankStatus = props.tankStatus ?? shell?.tankStatus ?? "loading";
  const sprache = props.sprache ?? shell?.sprache;
  const texte = shellTexte(sprache);
  const onLogout = props.onLogout ?? cfg?.onLogout ?? (() => {});
  const onKaufHref = props.onKaufHref ?? cfg?.onKaufHref;
  const includeBrand = props.includeBrand ?? true;
  const apps = props.apps ?? cfg?.apps;
  const neuesManuskript = props.neuesManuskript ?? { mode: "organizer" as const, returnHref: "" };
  useSupportLoader();

  // SM-152: href carries the current UI language too (middle-click / new tab), not only the window.open path.
  const spracheHome = typeof sprache === "string" ? sprache : undefined;
  const home = homepageUrl({ ...urls, homepage: urls.homepage ?? cfg?.urls.homepage }, spracheHome);
  const frischHome = (el: HTMLAnchorElement) => {
    const aktuell = homepageUrl({ ...urls, homepage: urls.homepage ?? cfg?.urls.homepage }, spracheHome);
    if (aktuell && el.getAttribute("href") !== aktuell) el.setAttribute("href", aktuell);
  };
  const organizerHref = appDeepLink("organizer", kontext, { ...urls, apps });

  return (
    <div className={cn("sh-header", props.className)} data-shell-header="">
      {includeBrand ? (
        <a
          href={home}
          className="sh-brand"
          onMouseDown={(e) => frischHome(e.currentTarget)}
          onFocus={(e) => frischHome(e.currentTarget)}
          onContextMenu={(e) => frischHome(e.currentTarget)}
          aria-label={texte.homeAria.replace("{brand}", brandName).replace("{wordmark}", wordmark).trim()}
          onClick={(e) => {
            if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            if (openHomepage(home)) e.preventDefault();
          }}
        >
          {typeof logo !== "string" && logo ? (
            logo
          ) : logoSrc ? (
            <img src={logoSrc} alt={brandName} className="h-6 w-auto lg:h-7" />
          ) : (
            <span className="font-display text-sm font-semibold">{brandName}</span>
          )}
          {wordmark ? <span className="border-l border-ink-border pl-3 font-display text-sm text-ink-muted">{wordmark}</span> : null}
        </a>
      ) : null}
      <nav aria-label={texte.navMain} data-nav-desktop="" className="sh-nav-desktop">
        {/* SM-139: only the shell renders header items; anything a host portals into this nav is hidden (shell-chrome.css). */}
        <div data-sh-own="" style={{ display: "contents" }}>
        <NavEintraege
          aktuelleApp={aktuelleApp}
          auth={auth}
          kontext={kontext}
          urls={{ ...urls, apps }}
          Link={Link}
          hostLink={hostLink}
          neuesManuskript={neuesManuskript}
          onFahrplan={onFahrplan}
          fahrplanSichtbar={fahrplanSichtbar}
          appWechselnSichtbar={appWechselnSichtbar}
          organizerHref={organizerHref}
          kontoHref={kontoHref}
          shopHref={shopHref}
          loginHref={loginHref}
          preiseHref={preiseHref}
          tarif={tarif}
          konto={konto}
          tankStatus={tankStatus}
          sprache={sprache}
          sprachwahl={props.sprachwahl}
          onLogout={onLogout}
          onKaufHref={onKaufHref}
          apps={apps}
        />
        <SupportSlot platz="desktop" />
        </div>
      </nav>
      <SupportSlot platz="mobile" />
      <Sheet>
        <SheetTrigger className="sh-nav-toggle" aria-label={texte.menu} data-nav-toggle="">
          <Menu className="size-5" aria-hidden="true" />
        </SheetTrigger>
        {/* SM-143: drawer uses the dark header colours, since all nav entries are styled for the ink header (text-ink-foreground). */}
        <SheetContent side="right" closeLabel={texte.close} className="sh-nav-sheet flex flex-col gap-4 overflow-y-auto" data-nav-sheet="">
          <nav aria-label={texte.navMobile} className="flex flex-col items-stretch gap-3 pt-8">
            <NavEintraege
              aktuelleApp={aktuelleApp}
              auth={auth}
              kontext={kontext}
              urls={{ ...urls, apps }}
              Link={Link}
              hostLink={hostLink}
              neuesManuskript={neuesManuskript}
              onFahrplan={onFahrplan}
              fahrplanSichtbar={fahrplanSichtbar}
              appWechselnSichtbar={appWechselnSichtbar}
              organizerHref={organizerHref}
              kontoHref={kontoHref}
              shopHref={shopHref}
              loginHref={loginHref}
              preiseHref={preiseHref}
              tarif={tarif}
              konto={konto}
              tankStatus={tankStatus}
              sprache={sprache}
              sprachwahl={props.sprachwahl}
              onLogout={onLogout}
              onKaufHref={onKaufHref}
              apps={apps}
            />
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function NavEintraege({
  aktuelleApp,
  auth,
  kontext,
  urls,
  Link,
  hostLink,
  neuesManuskript,
  onFahrplan,
  fahrplanSichtbar,
  appWechselnSichtbar,
  organizerHref,
  kontoHref,
  shopHref,
  loginHref,
  preiseHref,
  tarif,
  konto,
  tankStatus,
  sprache,
  sprachwahl = true,
  onLogout,
  onKaufHref,
  apps,
}: {
  sprachwahl?: boolean | undefined;
  aktuelleApp: AppId;
  auth: HauptmenueAuth;
  kontext: AuftragKontext;
  urls: UrlConfig;
  Link: LinkFn;
  hostLink: LinkFn | undefined;
  neuesManuskript: NeuesManuskript;
  onFahrplan: () => void;
  fahrplanSichtbar: boolean;
  appWechselnSichtbar: boolean;
  organizerHref: string;
  kontoHref: string;
  shopHref: string;
  loginHref: string;
  preiseHref: string;
  tarif: Tarif | null;
  konto: KontoStand | undefined;
  tankStatus: TankStatus;
  sprache: KontoSprache | undefined;
  onLogout: () => void;
  onKaufHref: ((href: string) => boolean) | undefined;
  apps: ShellApp[] | undefined;
}) {
  if (auth === "loading") {
    return <div aria-hidden="true" className="h-9 w-40 animate-pulse rounded-md bg-ink-foreground/10" />;
  }
  const texte = shellTexte(sprache);
  return navOrder(auth === "user").map((key) => {
    switch (key) {
      case "organizer":
        return aktuelleApp === "organizer" ? null : (
          <Link key={key} href={organizerHref} app="organizer" className={navCls} data-nav-key="organizer">
            Organizer
          </Link>
        );
      case "neu":
        return <NeuesManuskriptKnopf key={key} neu={neuesManuskript} urls={urls} sprache={sprache} className={navCls} />;
      case "apps":
        if (!appWechselnSichtbar) return null;
        return (
          <AppWechseln
            key={key}
            aktuelleApp={aktuelleApp}
            kontext={kontext}
            urls={urls}
            link={hostLink}
            apps={apps}
            sprache={sprache}
          />
        );
      case "fahrplan":
        if (!fahrplanSichtbar) return null;
        return (
          <button key={key} type="button" className={navCls} data-nav-key="fahrplan" title={texte.fahrplan} onClick={() => onFahrplan()}>
            {texte.fahrplan}
          </button>
        );
      case "konto":
        return (
          <KontoDropdown
            key={key}
            kontoHref={kontoHref}
            shopHref={shopHref}
            tarif={tarif}
            konto={konto}
            status={tankStatus}
            sprache={sprache}
            sprachwahl={sprachwahl}
            onLogout={onLogout}
            onKaufHref={onKaufHref}
          />
        );
      case "preise":
        return (
          <a key={key} href={preiseHref} className={navCls} data-nav-key="preise" data-kauf-tab="shop" onClick={(event) => kaufNavClick(event, preiseHref, onKaufHref)}>
            {texte.preise}
          </a>
        );
      case "anmelden":
        return (
          <a key={key} href={loginHref} className={navCls} data-nav-key="anmelden">
            {texte.anmelden}
          </a>
        );
      case "registrieren":
        return (
          <Button asChild key={key} className="shrink-0 rounded-full px-5 py-2.5">
            <a href={loginHref} data-nav-key="registrieren">
              {texte.registrieren}
            </a>
          </Button>
        );
    }
  });
}

function NeuesManuskriptKnopf({
  neu,
  urls,
  className,
  sprache,
}: {
  neu: NeuesManuskript;
  sprache?: KontoSprache | undefined;
  urls: UrlConfig;
  className: string;
}) {
  const texte = shellTexte(sprache);
  const pdf = neu.onPdfUpload ? (
    <DropdownMenuItem
      className="cursor-pointer"
      onSelect={() => neu.onPdfUpload?.()}
      data-neues-manuskript="pdf"
    >
      {texte.pdfExtrahieren}
    </DropdownMenuItem>
  ) : null;

  if (neu.mode === "upload") {
    if (!pdf) {
      return (
        <button type="button" className={className} onClick={neu.onClick} data-neues-manuskript="upload" data-nav-key="neu">
          {texte.neuesManuskript}
        </button>
      );
    }
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className={className} data-neues-manuskript="upload" data-nav-key="neu">
            {texte.neuesManuskript}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="cursor-pointer" onSelect={() => neu.onClick()} data-neues-manuskript="upload-file">
            {texte.dateiHochladen}
          </DropdownMenuItem>
          {pdf}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const href = organizerUploadUrl(neu.returnHref ?? "", urls);
  if (!pdf) {
    return (
      <a href={href} className={className} data-neues-manuskript="organizer" data-nav-key="neu">
        {texte.neuesManuskript}
      </a>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={className} data-neues-manuskript="organizer" data-nav-key="neu">
          {texte.neuesManuskript}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <a href={href} data-neues-manuskript="organizer-file">
            {texte.dateiHochladen}
          </a>
        </DropdownMenuItem>
        {pdf}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
