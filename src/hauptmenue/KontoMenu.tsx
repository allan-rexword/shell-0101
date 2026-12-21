import { shellTexte } from "../i18n/shell-texte";
import { SPRACH_OPTIONEN, waehleSprache } from "../i18n/sprachwahl";
import { useOptionalShell } from "../provider";
import type { MouseEvent } from "react";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { kontoKaufLabel, kontoTankView, type KontoSprache, type KontoStand, type Tarif, type TankStatus } from "./konto-stand";

export type { KontoSprache, KontoStand, Tarif, TankStatus } from "./konto-stand";
export {
  TANK_FEHLER_HINT,
  TANK_KEIN_TARIF_HINT,
  TANK_LEER_HINT,
  fmtZeichen,
  guthabenNavHref,
  guthabenNavLabel,
  guthabenStandKurz,
  hatAktivenTarif,
  hatKontoZahlen,
  kontoKaufLabel,
  kontoTankTooltip,
  kontoTankView,
  readKontoStand,
  readKontoTarif,
  tankPercent,
  tankTooltip,
  uiSprache,
} from "./konto-stand";

/** Unmodified left-clicks go through the host checkout helper; modified/middle clicks keep the native link. */
export function kaufNavClick(
  event: Pick<MouseEvent<HTMLAnchorElement>, "defaultPrevented" | "button" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey" | "preventDefault">,
  href: string,
  open?: ((href: string) => boolean) | undefined,
): void {
  if (!open) return;
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  open(href);
}

export function TarifTank({
  tarif,
  konto,
  kontoHref = "#",
  shopHref,
  status = "loading",
  sprache = "de",
  onKaufHref,
}: {
  tarif: Tarif | null;
  konto?: KontoStand | undefined;
  kontoHref?: string;
  shopHref?: string | undefined;
  status?: TankStatus;
  sprache?: KontoSprache | undefined;
  onKaufHref?: ((href: string) => boolean) | undefined;
}) {
  const view = kontoTankView({ ...konto, tarif: konto?.tarif ?? tarif }, status, sprache);
  const kaufHref = shopHref || kontoHref;
  return (
    <div data-testid="tarif-tank" className="border-b border-border px-3 py-2.5">
      <div className="flex min-w-0 flex-col gap-1.5">
        <a
          href={kontoHref}
          data-kauf-tab="tarif"
          onClick={(event) => kaufNavClick(event, kontoHref, onKaufHref)}
          title={view.unavailable ? undefined : view.tooltip}
          data-docuflat={konto?.hatDocuflat ? "true" : undefined}
          className="flex min-w-0 flex-col gap-1.5 rounded-sm text-xs outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="flex min-w-0 items-baseline gap-1.5">
            <span className="truncate whitespace-nowrap font-semibold text-foreground">{view.title}</span>
            {view.extra ? <span className="shrink-0 font-normal text-muted-foreground">{view.extra}</span> : null}
          </span>
          {view.subtitle ? <span className="truncate text-muted-foreground">{view.subtitle}</span> : null}
          {view.barHidden ? null : (
            <span
              role="img"
              aria-label={view.barLabel}
              data-empty={view.barPercent === null ? "true" : undefined}
              className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted"
            >
              {view.barPercent !== null ? <span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${view.barPercent}%` }} /> : null}
            </span>
          )}
          {view.stand ? (
            <span data-konto-stand="" className="text-xs font-normal text-muted-foreground">
              {view.stand}
            </span>
          ) : null}
        </a>
        {view.showKauf ? (
          <a
            href={kaufHref}
            data-kauf-tab="shop"
            data-testid="konto-tank-kaufen"
            onClick={(event) => kaufNavClick(event, kaufHref, onKaufHref)}
            className="rounded-sm text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {kontoKaufLabel(sprache)}
          </a>
        ) : null}
      </div>
    </div>
  );
}

const itemCls = "cursor-pointer rounded-sm px-3 py-2 text-sm font-semibold focus:bg-muted";

/** SM-138: DE | EN | FR in the account menu. Writes cookie sgo_lang, notifies the host, saves the account language. */
export function SprachUmschalter({ sprache = "de", onWahl }: { sprache?: KontoSprache | undefined; onWahl?: ((lang: KontoSprache) => void) | undefined }) {
  const shell = useOptionalShell();
  const texte = shellTexte(sprache);
  const waehle = (lang: KontoSprache) => {
    if (onWahl) { onWahl(lang); return; }
    const cfg = shell?.config;
    void waehleSprache(lang, {
      storageKey: cfg?.storageKeys.lang,
      speichern: cfg && shell?.auth === "user"
        ? (locale) => cfg.api(cfg.endpoints.uiLocale, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale }) })
        : undefined,
    });
  };
  return (
    <div role="group" aria-label={texte.sprache} data-testid="sprach-umschalter" className="flex flex-wrap items-center gap-1 border-t border-border px-3 py-2">
      <span className="mr-1 text-xs text-muted-foreground">{texte.sprache}</span>
      {SPRACH_OPTIONEN.map((lang) => (
        <button
          key={lang}
          type="button"
          data-sprache={lang}
          aria-pressed={lang === sprache}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); waehle(lang); }}
          className={"rounded-sm px-2 py-1 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/40 " + (lang === sprache ? "bg-primary text-primary-foreground" : "text-foreground hover:text-primary")}
        >
          {lang.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export function KontoDropdown({
  kontoHref,
  shopHref,
  tarif,
  konto,
  status,
  sprache,
  sprachwahl = true,
  onLogout,
  onKaufHref,
}: {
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
}) {
  const texte = shellTexte(sprache);
  const kaufHref = shopHref || kontoHref;
  const view = kontoTankView({ ...konto, tarif: konto?.tarif ?? tarif }, status, sprache ?? "de");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger data-nav-key="konto" className="inline-flex shrink-0 items-center gap-1 rounded-md text-sm font-semibold text-ink-foreground/90 outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40 data-[state=open]:text-primary">
        {texte.meinKonto}
        <ChevronDown className="size-4 opacity-80" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56 rounded-md border border-ink-border bg-card p-1 text-ink shadow-lg">
        <TarifTank tarif={tarif} konto={konto} kontoHref={kontoHref} shopHref={shopHref} status={status} sprache={sprache} onKaufHref={onKaufHref} />
        {view.showKauf ? (
          <DropdownMenuItem asChild className={itemCls}>
            <a href={kaufHref} data-kauf-tab="shop" onClick={(event) => kaufNavClick(event, kaufHref, onKaufHref)}>{kontoKaufLabel(sprache ?? "de")}</a>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild className={itemCls}>
          <a href={kontoHref} data-kauf-tab="tarif" onClick={(event) => kaufNavClick(event, kontoHref, onKaufHref)}>{texte.tarifZeichen}</a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={itemCls}>
          <a href={kontoHref}>{texte.kontodaten}</a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={itemCls}>
          <a href={shopHref} data-kauf-tab="shop" onClick={(event) => kaufNavClick(event, shopHref, onKaufHref)}>{texte.shop}</a>
        </DropdownMenuItem>
        {sprachwahl ? <SprachUmschalter sprache={sprache} /> : null}
        <DropdownMenuItem
          className={itemCls}
          onSelect={(e) => {
            e.preventDefault();
            onLogout();
          }}
        >
          {texte.ausloggen}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
