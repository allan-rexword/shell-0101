export type FahrplanStatus =
  | "offen"
  | "laeuft"
  | "erledigt"
  | "uebersprungen"
  | "veraltet"
  | "demnaechst"
  | "nicht_verfuegbar"
  | "optional"
  | string;

export type FahrplanLink = {
  type?: string;
  href?: string;
  app?: string;
  tab?: string;
  cta?: string;
  [key: string]: unknown;
};

export type FahrplanSchritt = {
  id: string;
  label: string;
  status: FahrplanStatus;
  etappe?: string;
  cta?: string;
  hint?: string;
  /** Language-neutral reason code for hint (e.g. gutachten_too_short); the shell words it per language. */
  hint_code?: string;
  hint_params?: Record<string, unknown>;
  optional?: boolean;
  coming_soon?: boolean;
  link?: FahrplanLink | null;
};

export type FahrplanEtappe = {
  id: string;
  label: string;
  status: FahrplanStatus;
  progress?: { done: number; total: number };
  steps: FahrplanSchritt[];
};

export type FahrplanDokument = {
  order_id: string;
  title?: string;
  ziel?: string | null;
  current_etappe?: string;
  next_step?: FahrplanSchritt | null;
  etappen: FahrplanEtappe[];
};

export type FahrplanFetch = (orderId: string, signal?: AbortSignal) => Promise<unknown>;
