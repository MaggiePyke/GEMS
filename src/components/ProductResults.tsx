"use client";
// The results: filter controls on top, then a grid of matching product cards.
// On phones the grid is one column; it grows to two and then three columns on
// wider screens (that's what "sm:" and "lg:" do).

import { useState } from "react";
import type { Product } from "@/data/sampleProducts";
import type { Location } from "@/lib/distance";
import { filterProducts, noFilters, type Filters } from "@/lib/filterProducts";
import FilterBar, { type LocationStatus } from "@/components/FilterBar";
import ProductCard from "@/components/ProductCard";

export default function ProductResults({ products }: { products: Product[] }) {
  // What the shopper has chosen, and where they are (if they've shared it).
  const [filters, setFilters] = useState<Filters>(noFilters);
  const [location, setLocation] = useState<Location | null>(null);
  const [locationStatus, setLocationStatus] =
    useState<LocationStatus>("unknown");
  const [locationError, setLocationError] = useState<string | null>(null);

  function requestLocation() {
    if (!("geolocation" in navigator)) {
      setLocationStatus("error");
      setLocationError("Your browser can't share its location.");
      return;
    }
    setLocationStatus("finding");
    setLocationError(null);

    // The browser asks the shopper for permission, then calls one of these back.
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationStatus("found");
      },
      (error) => {
        setLocationStatus("error");
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? "Location is turned off for this site. Allow it in your browser settings to filter by distance."
            : "We couldn't find your location. Please try again.",
        );
      },
      { timeout: 10000 },
    );
  }

  // Recalculated every time a filter or the location changes.
  const matches = filterProducts(products, filters, location);

  return (
    <section
      className="mt-16 w-full max-w-5xl"
      aria-labelledby="results-heading"
    >
      <h2 id="results-heading" className="text-2xl font-bold text-gray-900">
        Similar products near you
      </h2>

      {/* Honest label: these aren't real matches yet. */}
      <p className="mx-auto mt-2 max-w-xl rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900">
        Sample results: these businesses and products are made up while we build
        photo matching. Every photo shows the same list for now.
      </p>

      <FilterBar
        filters={filters}
        onChange={setFilters}
        locationStatus={locationStatus}
        locationError={locationError}
        onUseMyLocation={requestLocation}
      />

      {/* aria-live makes screen readers announce the new count when filters change. */}
      <p className="mt-6 text-left text-sm text-gray-600" aria-live="polite">
        Showing {matches.length} of {products.length} products
      </p>

      {matches.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map(({ product, distanceKm }) => (
            // "key" helps React keep track of each card in a list.
            <ProductCard
              key={product.id}
              product={product}
              distanceKm={distanceKm}
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-gray-300 p-10">
          <p className="font-medium text-gray-800">
            No products match these filters.
          </p>
          <button
            type="button"
            onClick={() => setFilters(noFilters)}
            className="mt-4 rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
          >
            Clear filters
          </button>
        </div>
      )}
    </section>
  );
}
