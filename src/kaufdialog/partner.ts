import { emptyDocumentFlatStatus, normalizeDocumentFlatActivation, normalizeDocumentFlatStatus, type DocumentFlatActivation } from "./document-flat";

export type DocumentFlatRequest = <T>(path: string, init?: RequestInit) => Promise<T>;

/** Reine Endpunktanbindung mit injiziertem Partner-Request; dadurch ohne globalen fetch testbar. */
export async function requestDocumentFlatStatus(request: DocumentFlatRequest, orderId: string) {
  const raw = await request<unknown>(`/faelle/${encodeURIComponent(orderId)}/document-flat`);
  const nested = raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)["document_flat_status"]
    : undefined;
  return normalizeDocumentFlatStatus(nested ?? raw) ?? emptyDocumentFlatStatus();
}

export async function requestDocumentFlatActivation(request: DocumentFlatRequest, orderId: string): Promise<DocumentFlatActivation> {
  const raw = await request<unknown>(`/faelle/${encodeURIComponent(orderId)}/document-flat`, { method: "POST" });
  return normalizeDocumentFlatActivation(raw);
}
