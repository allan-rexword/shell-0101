import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { SPRACH_EVENT } from "./i18n/sprachwahl";
import { resolveShellConfig, sessionEndpointUrl, type ResolvedShellConfig, type ShellConfig } from "./config";
import { setResolvedShellConfig } from "./runtime";
import { hatAktivenTarif, hatKontoZahlen, readKontoStand, uiSprache, type KontoStand, type Tarif, type TankStatus } from "./hauptmenue/konto-stand";

export type ShellContextValue = {
  config: ResolvedShellConfig;
  session: unknown;
  konto: KontoStand;
  tarif: Tarif | null;
  tankStatus: TankStatus;
  auth: "loading" | "user" | "guest";
  sprache: ReturnType<typeof uiSprache>;
  refreshSession: () => Promise<unknown>;
};

const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell(): ShellContextValue {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell must be used within ShellProvider");
  return value;
}

export function useOptionalShell(): ShellContextValue | null {
  return useContext(ShellContext);
}

function ShellSession({ children, auftrag }: { children: ReactNode; auftrag?: string | null | undefined }) {
  const config = useOptionalShell()?.config;
  if (!config) throw new Error("ShellSession requires ShellProvider");
  const sessionUrl = sessionEndpointUrl(config.endpoints.session, auftrag);
  const query = useQuery({
    queryKey: ["shell-session", sessionUrl],
    queryFn: () => config.api<unknown>(sessionUrl),
    enabled: typeof window !== "undefined",
    retry: false,
  });
  const [sprachVersion, setSprachVersion] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onSprache = () => setSprachVersion((v) => v + 1);
    window.addEventListener(SPRACH_EVENT, onSprache);
    return () => window.removeEventListener(SPRACH_EVENT, onSprache);
  }, []);
  const konto = readKontoStand(query.data ?? {});
  const tarif = konto.tarif ?? null;
  const tankStatus: TankStatus = query.isLoading
    ? "loading"
    : query.isError
      ? "error"
      : hatKontoZahlen(konto)
        ? hatAktivenTarif(konto)
          ? "werte"
          : "kein_tarif"
        : "kein_tarif";
  const auth: ShellContextValue["auth"] = query.isLoading
    ? "loading"
    : konto.loggedIn === false
      ? "guest"
      : konto.loggedIn === true || hatKontoZahlen(konto) || Boolean(tarif)
        ? "user"
        : "guest";
  const value = useMemo<ShellContextValue>(
    () => ({
      config,
      session: query.data,
      konto,
      tarif,
      tankStatus,
      auth,
      sprache: uiSprache(config.storageKeys.lang, query.data),
      refreshSession: query.refetch,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [auth, config, konto, query.data, query.refetch, tarif, tankStatus, sprachVersion],
  );
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function ShellProvider({
  config,
  children,
  queryClient,
  auftrag,
}: {
  config: ShellConfig;
  children: ReactNode;
  queryClient?: QueryClient;
  /** Active order id: session is fetched with `?auftrag=` so `zeichen.gesamt` includes Document-Flat. */
  auftrag?: string | null | undefined;
}) {
  const resolved = useMemo(() => resolveShellConfig(config), [config]);
  setResolvedShellConfig(resolved);
  const [owned] = useState(() => queryClient ?? new QueryClient());
  const client = queryClient ?? owned;
  const bootstrap: ShellContextValue = {
    config: resolved,
    session: undefined,
    konto: {},
    tarif: null,
    tankStatus: "loading",
    auth: "loading",
    sprache: uiSprache(resolved.storageKeys.lang),
    refreshSession: async () => undefined,
  };
  return (
    <QueryClientProvider client={client}>
      <ShellContext.Provider value={bootstrap}>
        <ShellSession auftrag={auftrag}>{children}</ShellSession>
      </ShellContext.Provider>
    </QueryClientProvider>
  );
}
