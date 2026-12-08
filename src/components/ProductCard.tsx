// One product, shown as a card. It receives the product as a "prop"
// (an input passed in by whoever uses this component).

import type { Product } from "@/data/sampleProducts";
import { tagLabel } from "@/data/tags";
import { productTags } from "@/lib/filterProducts";

// Formats 34 as "$34.00" in Canadian dollars.
const formatPrice = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
}).format;

// Show at most this many value tags on a card, to keep cards tidy.
const MAX_TAGS_SHOWN = 4;

type ProductCardProps = {
  product: Product;
  distanceKm?: number | null; // only known once the shopper shares their location
  reason?: string; // why this product was picked as similar
};

export default function ProductCard({
  product,
  distanceKm,
  reason,
}: ProductCardProps) {
  const { business } = product;
  const tags = productTags(product);

  return (
    <article className="flex flex-col rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm">
      {/* Stand-in picture until we have real product photos */}
      <div
        className="flex h-32 items-center justify-center rounded-xl bg-emerald-50 text-6xl"
        aria-hidden="true"
      >
        {product.emoji}
      </div>

      <h3 className="mt-4 font-semibold text-gray-900">{product.name}</h3>
      <p className="mt-1 text-sm text-gray-600">
        {business.name} · {business.neighbourhood}
      </p>
      {distanceKm != null && (
        <p className="mt-1 text-sm text-gray-500">
          {distanceKm.toFixed(1)} km away
        </p>
      )}
      <p className="mt-2 text-lg font-semibold text-gray-900">
        {formatPrice(product.priceCad)}
      </p>

      {reason && <p className="mt-2 text-sm italic text-gray-600">{reason}</p>}

      {/* The filters that apply to this product and its business */}
      {tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Values">
          {tags.slice(0, MAX_TAGS_SHOWN).map((tag) => (
            <li
              key={tag}
              className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900"
            >
              {tagLabel(tag)}
            </li>
          ))}
          {tags.length > MAX_TAGS_SHOWN && (
            // "title" shows the rest when hovering with a mouse.
            <li
              title={tags.slice(MAX_TAGS_SHOWN).map(tagLabel).join(", ")}
              className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
            >
              +{tags.length - MAX_TAGS_SHOWN} more
            </li>
          )}
        </ul>
      )}
    </article>
  );
}
