import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../ui/sheet";
import { cn } from "../lib/cn";
import { useOptionalShell } from "../provider";
import type { KontoSprache } from "../hauptmenue/konto-stand";
import { shellTexte } from "../i18n/shell-texte";
import { fahrplanPfad } from "./api";
import { applyKatalogToFahrplan } from "./katalog";
import { fahrplanZielName } from "./texte";
import { parseFahrplan, statusLabel } from "./parse";
import type { FahrplanDokument, FahrplanEtappe, FahrplanFetch, FahrplanSchritt, FahrplanStatus } from "./types";

type LinkProps = ComponentProps<"a"> & { app?: string; caseId?: string };

export const FAHRPLAN_TIMEOUT_MS = 20_000;

export function useFahrplanLoad({
  open,
  orderId,
  fetchFahrplan,
  timeoutMs = FAHRPLAN_TIMEOUT_MS,
  sprache = "de",
}: {
  open: boolean;
  orderId?: string | null | undefined;
  fetchFahrplan: FahrplanFetch;
  timeoutMs?: number | undefined;
  sprache?: KontoSprache | undefined;
}) {
  const texteRef = useRef(shellTexte(sprache));
  texteRef.current = shellTexte(sprache);
  const id = orderId?.trim() || "";
  const [doc, setDoc] = useState<FahrplanDokument | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const fetchRef = useRef(fetchFahrplan);
  fetchRef.current = fetchFahrplan;
  const timeoutRef = useRef(timeoutMs);
  timeoutRef.current = timeoutMs;

  useEffect(() => {
    if (!open) return;
    if (!id) {
      setDoc(null);
      setError(null);
      setLoading(false);
      setSlow(false);
      return;
    }
    const ac = new AbortController();
    let settled = false;
    setLoading(true);
    setError(null);
    setSlow(false);
    const wait = globalThis.setTimeout(() => {
      if (!ac.signal.aborted && !settled) setSlow(true);
    }, timeoutRef.current);
    void fetchRef
      .current(id, ac.signal)
      .then((raw) => {
        if (ac.signal.aborted) return;
        const parsed = parseFahrplan(raw, id);
        setDoc(parsed);
        if (!parsed) setError(texteRef.current.nichtLesbar);
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted) return;
        setDoc(null);
        setError(e instanceof Error ? e.message : texteRef.current.nichtErreichbar);
      })
      .finally(() => {
        settled = true;
        globalThis.clearTimeout(wait);
        if (ac.signal.aborted) return;
        setLoading(false);
        setSlow(false);
      });
    return () => {
      ac.abort();
      settled = true;
      globalThis.clearTimeout(wait);
      setLoading(false);
      setSlow(false);
    };
  }, [open, id, reloadKey]);

  return { id, doc, error, loading, slow, reload: () => setReloadKey((n) => n + 1) };
}

export function FahrplanPanel({
  open,
  onOpenChange,
  orderId,
  fetchFahrplan,
  link: Link = (props) => <a {...props} />,
  organizerHref,
  className,
  timeoutMs = FAHRPLAN_TIMEOUT_MS,
  sprache,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId?: string | null | undefined;
  fetchFahrplan: FahrplanFetch;
  link?: ((props: LinkProps) => ReactNode) | undefined;
  /** Host-built Organizer URL (`?fall=` + order id). */
  organizerHref?: string | undefined;
  className?: string | undefined;
  timeoutMs?: number | undefined;
  sprache?: KontoSprache | undefined;
}) {
  const shell = useOptionalShell();
  const lang = sprache ?? shell?.sprache ?? "de";
  const loaded = useFahrplanLoad({ open, orderId, fetchFahrplan, timeoutMs, sprache: lang });
  const texte = shellTexte(lang);
  const { id, error, loading, slow, reload } = loaded;
  const doc = loaded.doc ? applyKatalogToFahrplan(loaded.doc, lang, shell?.config.apps) : loaded.doc;

  if (!open) return null;

  const jumpHref = organizerHref?.trim() || "";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" closeLabel={texte.close} className={cn("flex w-full flex-col overflow-y-auto sm:max-w-md", className)} data-fahrplan-panel="">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">{texte.fahrplanTitel}</SheetTitle>
          <SheetDescription>
            {id ? doc?.title || texte.auftragNr.replace("{id}", id) : texte.fahrplanLeer}
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6 space-y-6">
          {id && jumpHref ? (
            <Link
              href={jumpHref}
              app="organizer"
              caseId={id}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              data-fahrplan-organizer=""
            >
              {texte.imOrganizer}
            </Link>
          ) : null}
          {doc?.ziel ? <p className="text-sm text-muted-foreground">{texte.ziel} {fahrplanZielName(doc.ziel, lang)}</p> : null}
          {doc?.next_step ? (
            <p className="rounded-md border border-border bg-secondary/40 px-3 py-2 text-sm">
              {texte.naechsterSchritt} <span className="font-semibold">{doc.next_step.label}</span>{" "}
              <span className="ml-1 text-xs text-muted-foreground">{statusLabel(doc.next_step.status, lang)}</span>
            </p>
          ) : null}
          {!id ? (
            <p className="text-sm text-muted-foreground">{texte.keinAuftrag}</p>
          ) : slow ? (
            <div className="space-y-3" data-fahrplan-timeout="">
              <p role="status" className="text-sm text-muted-foreground">
                {texte.braehtLaenger}
              </p>
              <button
                type="button"
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 py-2.5 text-sm font-semibold"
                data-fahrplan-reload=""
                onClick={reload}
              >
                {texte.erneutLaden}
              </button>
            </div>
          ) : loading ? (
            <p role="status" className="text-sm text-muted-foreground">
              {texte.wirdGeladen}
            </p>
          ) : error ? (
            <p role="alert" className="text-sm text-muted-foreground">
              {error}
            </p>
          ) : (
            doc?.etappen.map((etappe) => <EtappeBlock key={etappe.id} etappe={etappe} current={doc.current_etappe === etappe.id} sprache={lang} />)
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function EtappeBlock({ etappe, current, sprache }: { etappe: FahrplanEtappe; current: boolean; sprache: KontoSprache }) {
  const texte = shellTexte(sprache);
  return (
    <section className={cn("space-y-2 rounded-md border border-border p-3", current && "border-primary/50 bg-secondary/30")}>
      <div className="flex items-baseline justify-between gap-3 border-b border-border pb-1">
        <h3 className="text-sm font-semibold">
          {etappe.label}
          {current ? <>{" "}<span className="ml-1 text-xs font-normal text-primary">{texte.aktuell}</span></> : null}
        </h3>
        {etappe.progress ? (
          <span className="text-xs text-muted-foreground">
            {etappe.progress.done}/{etappe.progress.total}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">{statusLabel(etappe.status, sprache)}</span>
        )}
      </div>
      <ol className="space-y-2">
        {etappe.steps.map((step) => (
          <li key={step.id}>
            <Schrittzeile step={step} sprache={sprache} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function statusDot(status: FahrplanStatus): string {
  switch (status) {
    case "erledigt":
      return "bg-primary";
    case "laeuft":
      return "bg-gold";
    case "veraltet":
      return "bg-destructive/70";
    default:
      return "bg-muted-foreground/40";
  }
}

function Schrittzeile({ step, sprache }: { step: FahrplanSchritt; sprache: KontoSprache }) {
  return (
    <div className="flex gap-3 rounded-md border border-border/70 bg-card px-3 py-2 text-sm" data-fahrplan-step={step.id}>
      <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", statusDot(step.status))} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium text-foreground">{step.label}</span>{" "}
        <span className="text-xs text-muted-foreground">{statusLabel(step.status, sprache)}</span>
        {step.hint ? <>{" "}<span className="text-xs text-muted-foreground">{step.hint}</span></> : null}
      </span>
    </div>
  );
}

export { fahrplanPfad };
