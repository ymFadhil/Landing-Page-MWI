/**
 * EVERYTHING THE OWNER CAN CHANGE LIVES IN THIS FILE.
 *
 * Each business fact carries a status:
 *   "confirmed" – approved by the owner. Shown on the page AND given to Google (structured data).
 *   "listed"    – found on public listings, not yet approved. Shown on the page, NOT given to Google.
 *   "pending"   – unknown or conflicting. Never shown; the page asks visitors to message instead.
 * See docs/OWNER-CHECKLIST.md for what still needs an answer.
 */
export type Status = "confirmed" | "listed" | "pending";
export type Fact<T> = { value: T; status: Status };

export const shown = <T>(f: Fact<T>): T | null => (f.status === "pending" ? null : f.value);
export const confirmed = <T>(f: Fact<T>): T | null => (f.status === "confirmed" ? f.value : null);

export type OpeningHours = { days: string; hours: string; schema?: string };

export const site = {
  name: "Murtabak Wan Istimewa",
  tagline: "A Legacy Wrapped in Every Bite.",
  support: "Unfold the craft. Discover what's inside. Taste the tradition.",
  city: "Ipoh",
  /** As printed on the shop's own logo. */
  since: "1970",

  seo: {
    title: "Murtabak Wan Istimewa | Murtabak & Roti John in Ipoh",
    description:
      "Murtabak, Roti John and Wrap John in Ipoh, Perak. See the menu, order through WhatsApp or get directions to Murtabak Wan Istimewa.",
  },

  address: {
    status: "listed",
    value: {
      street: "Gerai 11, Majlis Bandaraya Ipoh, Jalan Raja Ashman Shah",
      area: "Taman Galeri Kepayang",
      postcode: "30450",
      city: "Ipoh",
      state: "Perak",
    },
  } as Fact<{ street: string; area: string; postcode: string; city: string; state: string }>,

  phone: { status: "listed", value: { display: "017-545 8779", e164: "60175458779" } } as Fact<{
    display: string;
    e164: string;
  }>,

  /** Listings disagree about hours. Fill in the week, then set status to "confirmed".
   *  e.g. { days: "Tuesday to Sunday", hours: "4pm to 11pm", schema: "Tu-Su 16:00-23:00" } */
  hours: { status: "pending", value: [] } as Fact<OpeningHours[]>,

  maps: {
    google:
      "https://www.google.com/maps/search/?api=1&query=Murtabak%20Wan%20Istimewa%20Ipoh&query_place_id=ChIJqx7voqLtyjERlehjQIY2hOM",
    waze: "https://www.waze.com/ul?q=Murtabak%20Wan%20Since%201970%20Ipoh&navigate=yes",
  },

  /** Official accounts only. Set to "listed" or "confirmed" to show the links. */
  social: { status: "pending", value: [] } as Fact<{ label: string; url: string }[]>,

  whatsapp: {
    general:
      "Hi, I'm interested in ordering from Murtabak Wan Istimewa. Could you share the available menu and ordering details?",
    hours: "Hi, are you open today? What time do you close?",
    /** {item} and {options} are filled in from the visitor's choice. */
    product:
      "Hi, I'd like to order from Murtabak Wan Istimewa.\n\nItem: {item}\n{options}\nCould you check availability, confirm the price and tell me when I can collect? Thank you.",
    note: "Your order is only confirmed once the shop replies to your message.",
  },

  reviews: {
    /** Opens the shop's own Google review page. */
    url: "https://search.google.com/local/reviews?placeid=ChIJqx7voqLtyjERlehjQIY2hOM",
    /** Set only from the live Google profile, e.g. { score: 4.6, count: 210 } */
    rating: { status: "pending", value: null } as Fact<{ score: number; count: number } | null>,
    /** Real excerpts only, with permission. */
    items: [] as { quote: string; author: string; source: string; url: string }[],
  },
} as const;

export const address = shown(site.address);
export const phone = shown(site.phone);
export const addressLine = address
  ? `${address.street}, ${address.area}, ${address.postcode} ${address.city}, ${address.state}`
  : null;
