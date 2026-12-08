// A grid of product cards. On phones it's one column; it grows to
// two and then three columns on wider screens (that's what "sm:" and "lg:" do).

import type { Product } from "@/data/sampleProducts";
import ProductCard from "@/components/ProductCard";

export default function ProductResults({ products }: { products: Product[] }) {
  return (
    <section className="mt-16 w-full max-w-5xl" aria-labelledby="results-heading">
      <h2 id="results-heading" className="text-2xl font-bold text-gray-900">
        Similar products near you
      </h2>

      {/* Honest label: these aren't real matches yet. */}
      <p className="mx-auto mt-2 max-w-xl rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900">
        Sample results: these businesses and products are made up while we build
        photo matching. Every photo shows the same list for now.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          // "key" helps React keep track of each card in a list.
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
