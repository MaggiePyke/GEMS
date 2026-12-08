// The values shoppers can filter by. One list, used everywhere: the sign-up
// form (/join), the server that checks sign-ups, and the shopper filters.
//
// "scope" says who it describes:
//   - "business": the business as a whole (e.g. who owns it). Asked once.
//   - "product":  a single product (e.g. vegan). Asked for each product,
//                 because one shop can sell both vegan and non-vegan things.
// The "id" is what we store in the database. Don't change an id once real
// businesses use it; the label can change freely.

export const TAGS = [
  // Ownership
  {
    id: "black-owned",
    label: "Black-owned",
    scope: "business",
    group: "Ownership",
  },
  {
    id: "women-owned",
    label: "Women-owned",
    scope: "business",
    group: "Ownership",
  },
  {
    id: "asian-owned",
    label: "Asian-owned",
    scope: "business",
    group: "Ownership",
  },
  {
    id: "latino-owned",
    label: "Latino/Hispanic-owned",
    scope: "business",
    group: "Ownership",
  },
  {
    id: "indigenous-owned",
    label: "Indigenous-owned",
    scope: "business",
    group: "Ownership",
  },
  {
    id: "lgbtq-owned",
    label: "LGBTQ+-owned",
    scope: "business",
    group: "Ownership",
  },
  {
    id: "veteran-owned",
    label: "Veteran-owned",
    scope: "business",
    group: "Ownership",
  },

  // How the business works
  {
    id: "small-local",
    label: "Small & Local Business",
    scope: "business",
    group: "Business values",
    hint: "Independent and Toronto-based, not a chain.",
  },
  {
    id: "eco-friendly",
    label: "Eco-Friendly & Sustainable",
    scope: "business",
    group: "Business values",
    hint: "For example low-waste packaging or recycled materials.",
  },
  {
    id: "fair-trade",
    label: "Fair Trade & Ethical Labor",
    scope: "business",
    group: "Business values",
    hint: "Fair pay and safe conditions for the people who make your products.",
  },
  {
    id: "b-corp",
    label: "B-Corp & Social Impact",
    scope: "business",
    group: "Business values",
    hint: "A certified B Corp, or a business with a social mission.",
  },

  // What a product is
  {
    id: "cruelty-free-vegan",
    label: "Cruelty-Free & Vegan",
    scope: "product",
    group: "Product",
    hint: "No animal testing and no animal ingredients.",
  },
  {
    id: "clean-ingredients",
    label: "Clean & Non-Toxic Ingredients",
    scope: "product",
    group: "Product",
  },
  {
    id: "organic",
    label: "Organic & Non-GMO",
    scope: "product",
    group: "Product",
  },
  {
    id: "allergen-friendly",
    label: "Dietary & Allergen-Friendly",
    scope: "product",
    group: "Product",
    hint: "For example gluten-free, nut-free, halal or kosher.",
  },
  {
    id: "handmade",
    label: "Handmade & Artisan",
    scope: "product",
    group: "Product",
  },
] as const satisfies readonly {
  id: string;
  label: string;
  scope: "business" | "product";
  group: string;
  hint?: string;
}[];

export type Tag = (typeof TAGS)[number];
export type TagId = Tag["id"];

export const TAG_GROUPS = ["Ownership", "Business values", "Product"] as const;

export const BUSINESS_TAGS = TAGS.filter((t) => t.scope === "business");
export const PRODUCT_TAGS = TAGS.filter((t) => t.scope === "product");

// Lists of just the ids, for checking answers on the server.
export const BUSINESS_TAG_IDS = BUSINESS_TAGS.map((t) => t.id) as [
  TagId,
  ...TagId[],
];
export const PRODUCT_TAG_IDS = PRODUCT_TAGS.map((t) => t.id) as [
  TagId,
  ...TagId[],
];

export function tagLabel(id: TagId): string {
  return TAGS.find((t) => t.id === id)?.label ?? id;
}
