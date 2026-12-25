import type { ProductImage } from "./menu";

/** THE FILM. Add `video` (a short, muted MP4 with frequent keyframes) to any scene and
 *  real footage replaces the rendered shot for that scene, scrubbed by scroll. */
export type FilmScene = { id: string; name: string; line: string; still: string; alt: string; video?: string };
export const film: FilmScene[] = [
  { id: "foundation", name: "The foundation", line: "Every great bite begins with the perfect foundation.", still: "/assets/film/01-foundation.webp", alt: "A ball of dough stretching into a thin sheet on a steel counter" },
  { id: "filling", name: "The filling", line: "Filled with flavour. Made with care.", still: "/assets/film/02-filling.webp", alt: "Filling landing in the middle of the stretched dough" },
  { id: "fold", name: "The fold", line: "Folded with craftsmanship.", still: "/assets/film/03-fold.webp", alt: "The sides of the dough folding over the filling" },
  { id: "sizzle", name: "The sizzle", line: "Where tradition meets the heat.", still: "/assets/film/04-sizzle.webp", alt: "A murtabak browning on a hot griddle with steam rising" },
  { id: "cut", name: "The perfect cut", line: "Golden on the outside. Irresistible inside.", still: "/assets/film/05-cut.webp", alt: "A knife opening the murtabak to show the filling" },
  { id: "reveal", name: "The final reveal", line: "This is Murtabak Wan Istimewa.", still: "/assets/food/concept-hero-1100.webp", alt: "Murtabak cut open on a wooden board" },
];

/** HERITAGE. Text here makes no claim beyond the logo's "Since 1970" until the family approves it.
 *  Add `year`, rewrite `text` and add a `photo` as each chapter is confirmed. */
export type Chapter = { id: string; title: string; year?: string; text: string; photo?: ProductImage; slot: string };
export const chapters: Chapter[] = [
  { id: "beginning", title: "The Beginning", year: "1970", text: "Every stall starts with one person, one griddle and a recipe worth repeating. Ours has been going since 1970, and the family is gathering the names and photographs for this page.", slot: "The first stall" },
  { id: "family", title: "The Family Journey", text: "A recipe like this is learned by standing next to someone. By watching their hands, then trying it with your own.", slot: "The family at work" },
  { id: "generation", title: "A New Generation", text: "The dough is still stretched by hand. The fold still has four sides. What changes is who is holding it.", slot: "The next pair of hands" },
  { id: "today", title: "Murtabak Wan Istimewa Today", text: "In Ipoh, at the griddle, making murtabak, Roti John and Wrap John to order. Come and taste the current chapter.", slot: "The stall today" },
];

/** THEN & NOW. Replace both images with an approved archive photo and a current one, then set isIllustration: false. */
export const thenNow = {
  isIllustration: true,
  before: { src: "/assets/world/stall-drawing.webp", alt: "Pencil-style drawing of a murtabak stall", label: "Drawn" },
  after: { src: "/assets/world/stall-lit.webp", alt: "The same illustrated stall lit up at night", label: "Lit" },
  width: 1600,
  height: 900,
  caption: "An illustrated stall, from first sketch to opening night. The family's own photographs will take this place.",
};

export type GalleryItem = ProductImage & { caption: string; shape: "wide" | "tall" | "square" };
export const gallery: GalleryItem[] = [
  { src: "/assets/food/concept-hero-1672.webp", alt: "Murtabak cut open on a dark wooden board", width: 1672, height: 941, caption: "Cut and ready", shape: "wide" },
  { src: "/assets/food/macro-filling.webp", alt: "Close view of the filling", width: 700, height: 450, caption: "Right to the edge", shape: "square" },
  { src: "/assets/film/03-fold.webp", alt: "Dough folding over the filling", width: 1600, height: 900, caption: "Mid-fold", shape: "square" },
  { src: "/assets/world/stall-lit.webp", alt: "A street-food stall lit up at night", width: 1600, height: 900, caption: "Lights on", shape: "wide" },
  { src: "/assets/film/04-sizzle.webp", alt: "Murtabak browning on the griddle", width: 1600, height: 900, caption: "On the heat", shape: "square" },
  { src: "/assets/food/macro-crust.webp", alt: "Close view of the browned crust", width: 672, height: 450, caption: "Where it crisps", shape: "square" },
  { src: "/assets/food/roti-john.webp", alt: "Illustration of a filled Roti John", width: 1100, height: 825, caption: "Roti John", shape: "wide" },
  { src: "/assets/film/01-foundation.webp", alt: "Dough being stretched thin", width: 1600, height: 900, caption: "Stretched thin", shape: "wide" },
];
