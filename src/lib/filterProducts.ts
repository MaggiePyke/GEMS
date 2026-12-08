// The filtering rules, kept separate from the page design so they're easy
// to read, change and test on their own.

import type { Product } from "@/data/sampleProducts";
import { distanceKm, type Location } from "@/lib/distance";

export type Filters = {
  blackOwned: boolean; // true = only show Black-owned businesses
  ecoCertified: boolean; // true = only show eco-certified businesses
  maxPriceCad: number | null; // null = any price
  maxDistanceKm: number | null; // null = any distance
};

export const noFilters: Filters = {
  blackOwned: false,
  ecoCertified: false,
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
    if (filters.blackOwned && !business.blackOwned) continue;
    if (filters.ecoCertified && !business.ecoCertified) continue;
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

  // When we know distances, show the closest first.
  if (shopperLocation) {
    matches.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }
  return matches;
}
