"use client";
// The filter controls. This component only *shows* the filters and reports
// changes; the parent (ProductResults) remembers the choices and does the filtering.

import { useState } from "react";
import { TAG_GROUPS, TAGS } from "@/data/tags";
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
  // Whether the panel of value filters is open.
  const [showValues, setShowValues] = useState(false);

  return (
    <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        {/* Opens the panel of value filters (Black-owned, Vegan, ...) below. */}
        <button
          type="button"
          onClick={() => setShowValues(!showValues)}
          aria-expanded={showValues}
          aria-controls="value-filters"
          className="rounded-full border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
        >
          Filter by values
          {filters.tags.length > 0 && ` (${filters.tags.length})`}
          <span aria-hidden="true"> {showValues ? "▴" : "▾"}</span>
        </button>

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

      {showValues && (
        <div
          id="value-filters"
          className="mt-4 space-y-4 border-t border-gray-100 pt-4"
        >
          {TAG_GROUPS.map((group) => (
            <div key={group}>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {group}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {TAGS.filter((t) => t.group === group).map((tag) => {
                  const on = filters.tags.includes(tag.id);
                  return (
                    // aria-pressed tells screen readers this button is on or off.
                    <button
                      key={tag.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        onChange({
                          ...filters,
                          tags: on
                            ? filters.tags.filter((t) => t !== tag.id)
                            : [...filters.tags, tag.id],
                        })
                      }
                      className={`rounded-full border px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 ${
                        on
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-gray-300 bg-white text-gray-800 hover:border-emerald-500"
                      }`}
                    >
                      {on && <span aria-hidden="true">✓ </span>}
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {filters.tags.length > 0 && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, tags: [] })}
              className="text-sm font-medium text-gray-600 underline hover:text-gray-900"
            >
              Clear value filters
            </button>
          )}
        </div>
      )}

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
