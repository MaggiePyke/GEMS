// The filtering rules, kept separate from the page design so they're easy
// to read, change and test on their own.

import type { Product } from "@/data/sampleProducts";
import type { TagId } from "@/data/tags";
import { distanceKm, type Location } from "@/lib/distance";

export type Filters = {
  tags: TagId[]; // only show products that have ALL of these (empty = any)
  maxPriceCad: number | null; // null = any price
  maxDistanceKm: number | null; // null = any distance
};

export const noFilters: Filters = {
  tags: [],
  maxPriceCad: null,
  maxDistanceKm: null,
};

// A product plus how far away it is (only known once we have the shopper's location).
export type ProductMatch = { product: Product; distanceKm: number | null };

export function filterProducts(
  products: Product[],
  filters: Filters,
  shopperLocation: Location | null,
): ProductMatch[] {
  const matches: ProductMatch[] = [];

  for (const product of products) {
    const { business } = product;
    const distance = shopperLocation
      ? distanceKm(shopperLocation, business)
      : null;

    // Each rule skips ("continue") products that don't pass it.
    // A product has its own tags plus its business's tags.
    const tags = productTags(product);
    if (!filters.tags.every((tag) => tags.includes(tag))) continue;
    if (filters.maxPriceCad !== null && product.priceCad > filters.maxPriceCad)
      continue;
    // Distance only applies once we know where the shopper is.
    if (
      filters.maxDistanceKm !== null &&
      distance !== null &&
      distance > filters.maxDistanceKm
    )
      continue;

    matches.push({ product, distanceKm: distance });
  }

  // Products stay in the order they came in (best match first).
  return matches;
}

// All the filters that apply to a product: its own, plus its business's.
export function productTags(product: Product): TagId[] {
  return [...product.business.tags, ...product.tags];
}
