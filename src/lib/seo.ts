import { confirmed, site } from "@/content/site";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
/** Search engines are only invited once the real address is set, and never on a test address. */
export const isLive = siteUrl !== "" && process.env.NEXT_PUBLIC_NOINDEX !== "1";
export const baseUrl = siteUrl || "http://localhost:3210";

/** Only facts marked "confirmed" in site.ts are given to search engines. */
export function restaurantSchema() {
  const a = confirmed(site.address), p = confirmed(site.phone), h = confirmed(site.hours), s = confirmed(site.social);
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: site.name,
    url: baseUrl,
    slogan: site.tagline,
    servesCuisine: "Malaysian",
    foundingDate: site.since,
    hasMenu: `${baseUrl}/#menu`,
    ...(a && { address: { "@type": "PostalAddress", streetAddress: `${a.street}, ${a.area}`, postalCode: a.postcode, addressLocality: a.city, addressRegion: a.state, addressCountry: "MY" } }),
    ...(p && { telephone: `+${p.e164}` }),
    ...(h?.length && { openingHours: h.map((x) => x.schema).filter(Boolean) }),
    ...(s?.length && { sameAs: s.map((x) => x.url) }),
  };
}
