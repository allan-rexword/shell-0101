import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { resolveShellConfig, type ResolvedShellConfig, type ShellConfig } from "./config";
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

function ShellSession({ children }: { children: ReactNode }) {
  const config = useOptionalShell()?.config;
  if (!config) throw new Error("ShellSession requires ShellProvider");
  const query = useQuery({
    queryKey: ["shell-session", config.endpoints.session],
    queryFn: () => config.api<unknown>(config.endpoints.session),
    enabled: typeof window !== "undefined",
    retry: false,
  });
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
      sprache: uiSprache(config.storageKeys.lang),
      refreshSession: query.refetch,
    }),
    [auth, config, konto, query.data, query.refetch, tarif, tankStatus],
  );
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function ShellProvider({
  config,
  children,
  queryClient,
}: {
  config: ShellConfig;
  children: ReactNode;
  queryClient?: QueryClient;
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
        <ShellSession>{children}</ShellSession>
      </ShellContext.Provider>
    </QueryClientProvider>
  );
}
