import { phone, site } from "@/content/site";

/** A wa.me link with the message filled in. Opening it sends nothing by itself. */
export const whatsapp = (text: string = site.whatsapp.general) =>
  phone ? `https://wa.me/${phone.e164}?text=${encodeURIComponent(text)}` : "#visit";

export const productMessage = (item: string, options: { label: string; value: string }[]) =>
  site.whatsapp.product
    .replace("{item}", item)
    .replace("{options}", options.map((o) => `${o.label}: ${o.value}\n`).join(""));

export const tel = phone ? `tel:+${phone.e164}` : null;
