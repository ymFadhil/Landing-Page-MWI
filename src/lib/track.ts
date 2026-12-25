/** Conversion events only. Never pass message content or personal details. */
export type TrackEvent = "menu_cta" | "whatsapp" | "phone" | "google_maps" | "waze" | "social" | "reviews" | "game_complete";
export function track(event: TrackEvent, detail: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  const w = window as Window & { dataLayer?: unknown[] };
  w.dataLayer?.push({ event, ...detail });
}
