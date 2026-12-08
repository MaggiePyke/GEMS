// Choices offered on the business forms (/join and /account).
// Used by both the form (to show the dropdowns) and the server (to check answers).

// Toronto neighbourhoods with a rough centre point. We use the neighbourhood,
// not the exact address, to estimate how far a shop is from a shopper, so we
// don't need a paid map service to look addresses up.
export const NEIGHBOURHOODS = [
  { name: "The Annex", latitude: 43.6703, longitude: -79.4072 },
  { name: "The Beaches", latitude: 43.671, longitude: -79.296 },
  { name: "Bloor West Village", latitude: 43.6503, longitude: -79.484 },
  { name: "Cabbagetown", latitude: 43.667, longitude: -79.366 },
  { name: "Chinatown", latitude: 43.6529, longitude: -79.398 },
  { name: "Church-Wellesley Village", latitude: 43.6655, longitude: -79.381 },
  { name: "Corso Italia", latitude: 43.678, longitude: -79.445 },
  { name: "Danforth / Greektown", latitude: 43.678, longitude: -79.35 },
  { name: "Distillery District", latitude: 43.6503, longitude: -79.3596 },
  { name: "Downtown Core", latitude: 43.651, longitude: -79.383 },
  { name: "East York", latitude: 43.691, longitude: -79.328 },
  { name: "Etobicoke", latitude: 43.6205, longitude: -79.5132 },
  { name: "Forest Hill", latitude: 43.694, longitude: -79.414 },
  { name: "Gerrard India Bazaar", latitude: 43.672, longitude: -79.324 },
  { name: "High Park", latitude: 43.6465, longitude: -79.4637 },
  { name: "Jane and Finch", latitude: 43.758, longitude: -79.518 },
  { name: "The Junction", latitude: 43.6655, longitude: -79.4673 },
  { name: "Kensington Market", latitude: 43.6547, longitude: -79.4005 },
  { name: "Koreatown", latitude: 43.664, longitude: -79.417 },
  { name: "Leslieville", latitude: 43.6626, longitude: -79.3346 },
  { name: "Liberty Village", latitude: 43.638, longitude: -79.42 },
  { name: "Little Italy", latitude: 43.655, longitude: -79.414 },
  {
    name: "Little Jamaica (Eglinton West)",
    latitude: 43.6935,
    longitude: -79.4425,
  },
  { name: "Little Portugal", latitude: 43.648, longitude: -79.429 },
  {
    name: "Midtown (Yonge & Eglinton)",
    latitude: 43.7066,
    longitude: -79.3984,
  },
  { name: "North York", latitude: 43.7615, longitude: -79.4111 },
  { name: "Parkdale", latitude: 43.64, longitude: -79.437 },
  { name: "Queen West", latitude: 43.6465, longitude: -79.4097 },
  { name: "Regent Park", latitude: 43.66, longitude: -79.361 },
  { name: "Rexdale", latitude: 43.721, longitude: -79.573 },
  { name: "Roncesvalles", latitude: 43.647, longitude: -79.449 },
  { name: "Scarborough", latitude: 43.7731, longitude: -79.2578 },
  { name: "St. Lawrence Market", latitude: 43.6487, longitude: -79.3716 },
  {
    name: "Trinity Bellwoods / Ossington",
    latitude: 43.6475,
    longitude: -79.419,
  },
  { name: "Weston", latitude: 43.701, longitude: -79.515 },
  { name: "Yorkville", latitude: 43.671, longitude: -79.393 },
] as const;

// For shops outside these areas. The admin can set a position later.
export const OTHER_NEIGHBOURHOOD = "Somewhere else in Toronto";

export const CATEGORIES = [
  "Accessories",
  "Art",
  "Beauty",
  "Clothing",
  "Food",
  "Home",
  "Jewellery",
  "Kids",
  "Shoes",
  "Stationery",
  "Other",
] as const;

// A generous safety limit on gems (products) in one catalog, to stop abuse.
// Owners won't normally get anywhere near it.
export const MAX_PRODUCTS = 100;

// The shortest password an owner can choose when they apply.
export const MIN_PASSWORD_LENGTH = 8;
