import type { Product } from "@/content/menu";

const rm = (n: number) => `RM${Number.isInteger(n) ? n : n.toFixed(2)}`;

/** Looks up "Ayam", or "Mini / Ayam" for items that come in sizes. */
export function priceFor(p: Product, picked: Record<string, string>): string | null {
  if (!p.prices) return null;
  const key = p.options.filter((o) => !o.optional && picked[o.id]).map((o) => picked[o.id]).join(" / ");
  const n = p.prices[key];
  return n == null ? null : rm(n);
}
export const priceList = (p: Product) => (p.prices ? Object.entries(p.prices).map(([k, n]) => ({ label: k, price: rm(n) })) : null);
