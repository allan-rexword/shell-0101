import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { cn } from "../lib/cn";
import type { AppId, AuftragKontext, LinkFn, ShellApp } from "../config";
import { menueAppGruppen, type MenueAppGruppe } from "./katalog";
import { AppGlyph } from "./glyphs";
import type { KontoSprache } from "./konto-stand";
import { shellTexte } from "../i18n/shell-texte";
import { appDeepLink, type UrlConfig } from "./urls";

const navCls =
  "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md text-sm font-semibold text-ink-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40 data-[state=open]:text-primary";

export function AppWechseln({
  aktuelleApp,
  kontext,
  urls,
  link: HostLink,
  className = navCls,
  apps,
  sprache = "de",
}: {
  aktuelleApp: AppId;
  kontext: AuftragKontext;
  urls: UrlConfig;
  link?: LinkFn | undefined;
  className?: string | undefined;
  apps?: ShellApp[] | undefined;
  sprache?: KontoSprache | undefined;
}) {
  const sections = menueAppGruppen(aktuelleApp, apps ?? urls.apps, sprache);
  const caseId = kontext.auftrag?.trim() || "";
  const itemCls =
    "flex min-h-11 items-start gap-2.5 rounded-md px-2 py-2 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={className} data-app-wechseln="" data-nav-key="apps">
        {shellTexte(sprache).appWechseln}
        <ChevronDown className="size-4 opacity-80" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="max-h-[min(85vh,40rem)] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto overflow-x-hidden rounded-lg border border-ink-border bg-card p-2 text-ink shadow-lg sm:max-h-none sm:w-[min(40rem,calc(100vw-2rem))] sm:overflow-visible"
      >
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section, index) => (
            <AppGruppe
              key={section.group?.id ?? "weitere"}
              section={section}
              first={index === 0}
              kontext={kontext}
              urls={urls}
              HostLink={HostLink}
              caseId={caseId}
              itemCls={itemCls}
              apps={apps}
            />
          ))}
        </ul>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AppGruppe({
  section,
  first,
  kontext,
  urls,
  HostLink,
  caseId,
  itemCls,
  apps,
}: {
  section: MenueAppGruppe;
  first: boolean;
  kontext: AuftragKontext;
  urls: UrlConfig;
  HostLink: LinkFn | undefined;
  caseId: string;
  itemCls: string;
  apps: ShellApp[] | undefined;
}) {
  return (
    <>
      {section.group ? (
        <li className="col-span-full" data-app-group={section.group.id}>
          <p className={cn("border-b border-border px-1 pb-1 text-xs font-semibold text-muted-foreground", first ? "mt-0" : "mt-2")}>
            {section.group.label}
          </p>
        </li>
      ) : null}
      {section.apps.map((app) => {
        const href = appDeepLink(app, kontext, { ...urls, apps: apps ?? urls.apps });
        const body = (
          <>
            {typeof app.icon !== "string" && app.icon ? (
              app.icon
            ) : (
              <AppGlyph app={typeof app.icon === "string" ? app.icon : app.id} className="mt-0.5 size-9 shrink-0" />
            )}
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{app.label}</span>
              {app.claim ? <span className="block text-xs font-normal leading-snug text-muted-foreground">{app.claim}</span> : null}
            </span>
          </>
        );
        return (
          <li key={app.id} data-app-id={app.id}>
            {HostLink ? (
              <HostLink href={href} app={app.id} {...(caseId ? { caseId } : {})} className={itemCls}>
                {body}
              </HostLink>
            ) : (
              <a href={href} className={itemCls}>
                {body}
              </a>
            )}
          </li>
        );
      })}
    </>
  );
}
