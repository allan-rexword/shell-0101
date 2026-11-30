/** Partner REST path used by Organizer and this panel. */
export function fahrplanPfad(orderId: string): string {
  return `/faelle/${encodeURIComponent(orderId)}/prozess`;
}
