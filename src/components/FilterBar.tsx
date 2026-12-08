"use client";
// The filter controls. This component only *shows* the filters and reports
// changes; the parent (ProductResults) remembers the choices and does the filtering.

import type { Filters } from "@/lib/filterProducts";

export type LocationStatus = "unknown" | "finding" | "found" | "error";

type FilterBarProps = {
  filters: Filters;
  onChange: (filters: Filters) => void;
  locationStatus: LocationStatus;
  locationError: string | null;
  onUseMyLocation: () => void;
};

const priceOptions = [
  { label: "Any price", value: null },
  { label: "Under $25", value: 25 },
  { label: "Under $50", value: 50 },
  { label: "Under $100", value: 100 },
];

const distanceOptions = [
  { label: "Any distance", value: null },
  { label: "Within 2 km", value: 2 },
  { label: "Within 5 km", value: 5 },
  { label: "Within 10 km", value: 10 },
];

// <select> values are always text, so we store "" for "any" and turn it back into null.
function toNumberOrNull(text: string) {
  return text === "" ? null : Number(text);
}

const selectClass =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400";

export default function FilterBar({
  filters,
  onChange,
  locationStatus,
  locationError,
  onUseMyLocation,
}: FilterBarProps) {
  return (
    <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        {/* Checkboxes. "...filters" copies the current choices, then we change one. */}
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-800">
          <input
            type="checkbox"
            checked={filters.blackOwned}
            onChange={(e) =>
              onChange({ ...filters, blackOwned: e.target.checked })
            }
            className="size-4 accent-emerald-600"
          />
          Black-owned
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-800">
          <input
            type="checkbox"
            checked={filters.ecoCertified}
            onChange={(e) =>
              onChange({ ...filters, ecoCertified: e.target.checked })
            }
            className="size-4 accent-emerald-600"
          />
          Eco-certified
        </label>

        <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
          Price
          <select
            value={filters.maxPriceCad ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                maxPriceCad: toNumberOrNull(e.target.value),
              })
            }
            className={selectClass}
          >
            {priceOptions.map((option) => (
              <option key={option.label} value={option.value ?? ""}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
            Distance
            {/* Disabled until we know where the shopper is. */}
            <select
              value={filters.maxDistanceKm ?? ""}
              onChange={(e) =>
                onChange({
                  ...filters,
                  maxDistanceKm: toNumberOrNull(e.target.value),
                })
              }
              disabled={locationStatus !== "found"}
              className={selectClass}
            >
              {distanceOptions.map((option) => (
                <option key={option.label} value={option.value ?? ""}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {locationStatus !== "found" && (
            <button
              type="button"
              onClick={onUseMyLocation}
              disabled={locationStatus === "finding"}
              className="rounded-full border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 disabled:opacity-60"
            >
              {locationStatus === "finding"
                ? "Finding you…"
                : "Use my location"}
            </button>
          )}
        </div>
      </div>

      {locationStatus === "found" && (
        <p className="mt-3 text-xs text-gray-500">
          Using your location to measure distance. It stays on your device.
        </p>
      )}
      {locationError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {locationError}
        </p>
      )}
    </div>
  );
}
