export type ProductImage = { src: string; alt: string; width: number; height: number };
export type OptionGroup = { id: string; label: string; choices: string[]; optional?: boolean };
export type Product = {
  id: string;
  name: string;
  description: string;
  options: OptionGroup[];
  /** Price per choice, e.g. { "Ayam": 0 }. For sized items use "Mini / Ayam".
   *  Leave as null until the owner approves; the page then invites visitors to ask. */
  prices: Record<string, number> | null;
  images: ProductImage[];
  /** Shows the rotatable model in the product detail. */
  model?: "murtabak" | "roti-john" | "wrap-john" | "cheese";
};

const fillings: OptionGroup = { id: "filling", label: "Filling", choices: ["Ayam", "Daging", "Kambing"] };
const cheese: OptionGroup = { id: "cheese", label: "Add cheese", choices: ["Mozzarella", "Sliced cheese"], optional: true };

/** Shown beside every picture until real product photography replaces it. */
export const imageNotice = "Concept artwork, not a photograph of the actual dish.";
export const imagesAreConcept = true;

export const products: Product[] = [
  {
    id: "murtabak",
    name: "Murtabak",
    description: "Thin dough folded around a savoury filling, then cooked on the griddle until the outside turns crisp.",
    options: [fillings, cheese],
    prices: null,
    images: [
      { src: "/assets/food/concept-hero-1100.webp", alt: "Cut murtabak on a wooden board with its filling showing", width: 1100, height: 619 },
      { src: "/assets/food/macro-filling.webp", alt: "Close view of the filling inside a cut murtabak", width: 700, height: 450 },
      { src: "/assets/food/macro-crust.webp", alt: "Close view of a browned murtabak crust", width: 672, height: 450 },
    ],
    model: "murtabak",
  },
  {
    id: "roti-john",
    name: "Roti John",
    description: "A long loaf, split and filled. Mini for one, Jumbo for a bigger appetite.",
    options: [{ id: "size", label: "Size", choices: ["Mini", "Jumbo"] }, fillings, cheese],
    prices: null,
    images: [{ src: "/assets/food/roti-john.webp", alt: "Illustration of a filled Roti John loaf", width: 1100, height: 825 }],
    model: "roti-john",
  },
  {
    id: "wrap-john",
    name: "Wrap John",
    description: "The Roti John idea, rolled up in a wrap you can hold in one hand.",
    options: [fillings, cheese],
    prices: null,
    images: [{ src: "/assets/food/wrap-john.webp", alt: "Illustration of a Wrap John cut in half", width: 1100, height: 825 }],
    model: "wrap-john",
  },
  {
    id: "cheese",
    name: "Cheese add-on",
    description: "Mozzarella for the stretch, sliced cheese for the melt. Add either to your order.",
    options: [{ id: "cheese", label: "Cheese", choices: ["Mozzarella", "Sliced cheese"] }],
    prices: null,
    images: [{ src: "/assets/food/cheese.webp", alt: "Illustration of cheese stretching between two halves of a murtabak", width: 1100, height: 825 }],
    model: "cheese",
  },
];

/** Parts of the murtabak. Points with confirmed: false stay hidden until the owner approves the recipe details. */
export type AnatomyPoint = { id: string; title: string; text: string; x: number; y: number; r: number; confirmed: boolean };
export const anatomy: AnatomyPoint[] = [
  { id: "crust", title: "The crisp outside", text: "Dough stretched thin meets a hot griddle. This is the part you hear when you bite.", x: 62, y: 60, r: 15, confirmed: true },
  { id: "filling", title: "The filling", text: "Your choice of ayam, daging or kambing, packed right to the corners.", x: 52, y: 73, r: 12, confirmed: true },
  { id: "marks", title: "The griddle marks", text: "Dark patches form wherever the dough blisters and touches the heat first.", x: 83, y: 46, r: 13, confirmed: true },
  { id: "fold", title: "The fold", text: "Four sides folded in, one over another. It seals the filling with nothing but dough.", x: 76, y: 78, r: 11, confirmed: true },
  { id: "egg", title: "Egg", text: "To be described by the owner.", x: 62.5, y: 79, r: 5, confirmed: false },
  { id: "onion", title: "Onion", text: "To be described by the owner.", x: 53, y: 67, r: 5, confirmed: false },
  { id: "seasoning", title: "Seasoning", text: "To be described by the owner.", x: 46, y: 70, r: 6, confirmed: false },
];
