import type { MouseEvent } from "react";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import {
  guthabenNavLabel,
  guthabenStandKurz,
  kontoKaufLabel,
  kontoTankView,
  type KontoSprache,
  type KontoStand,
  type Tarif,
  type TankStatus,
} from "./konto-stand";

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
          className="flex min-w-0 flex-col gap-1.5 rounded-sm text-xs outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="flex min-w-0 items-baseline gap-1.5">
            <span className="truncate font-semibold text-foreground">{view.title}</span>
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

export function KontoDropdown({
  kontoHref,
  shopHref,
  tarif,
  konto,
  status,
  sprache,
  onLogout,
  onKaufHref,
}: {
  kontoHref: string;
  shopHref: string;
  tarif: Tarif | null;
  konto?: KontoStand | undefined;
  status: TankStatus;
  sprache?: KontoSprache | undefined;
  onLogout: () => void;
  onKaufHref?: ((href: string) => boolean) | undefined;
}) {
  const kaufHref = shopHref || kontoHref;
  const view = kontoTankView({ ...konto, tarif: konto?.tarif ?? tarif }, status, sprache ?? "de");
  const standKurz = guthabenStandKurz({ ...konto, tarif: konto?.tarif ?? tarif }, status, sprache ?? "de");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger data-nav-key="konto" className="inline-flex shrink-0 items-center gap-1 rounded-md text-sm font-semibold text-ink-foreground/90 outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40 data-[state=open]:text-primary">
        Mein Konto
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
          <a href={kontoHref} data-kauf-tab="tarif" data-nav-guthaben="" onClick={(event) => kaufNavClick(event, kontoHref, onKaufHref)}>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span>{guthabenNavLabel(konto, status, sprache ?? "de")}</span>
              {standKurz ? (
                <span data-konto-stand="" className="text-xs font-normal text-muted-foreground">
                  {standKurz}
                </span>
              ) : null}
            </span>
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={itemCls}>
          <a href={kontoHref} data-kauf-tab="tarif" onClick={(event) => kaufNavClick(event, kontoHref, onKaufHref)}>Tarif & Zeichen</a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={itemCls}>
          <a href={kontoHref}>Kontodaten</a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={itemCls}>
          <a href={shopHref} data-kauf-tab="shop" onClick={(event) => kaufNavClick(event, shopHref, onKaufHref)}>Shop</a>
        </DropdownMenuItem>
        <DropdownMenuItem
          className={itemCls}
          onSelect={(e) => {
            e.preventDefault();
            onLogout();
          }}
        >
          Ausloggen
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
