// SAMPLE DATA — every business and product here is made up.
// It lets us build and test the results page and the filters before we
// connect real Toronto businesses. Any resemblance to a real shop is
// a coincidence; don't treat these tags as facts about anyone.

// A "type" describes the shape of our data, so TypeScript can warn us
// if we forget a field or misspell one.
import type { TagId } from "@/data/tags";

export type Business = {
  name: string;
  neighbourhood: string;
  tags: TagId[]; // business filters, e.g. "women-owned" (see src/data/tags.ts)
  // Rough map position of the neighbourhood, so we can work out distance later.
  latitude: number;
  longitude: number;
};

export type Product = {
  id: string;
  name: string;
  category: string;
  priceCad: number; // price in Canadian dollars
  emoji: string; // a stand-in picture until we have real product photos
  tags: TagId[]; // product filters, e.g. "handmade"
  business: Business;
};

// The made-up businesses. Neighbourhoods and positions are real Toronto areas.
const businesses = {
  clayAndKiln: {
    name: "Clay & Kiln Studio",
    neighbourhood: "Kensington Market",
    tags: ["women-owned", "small-local", "eco-friendly"],
    latitude: 43.6547,
    longitude: -79.4005,
  },
  northStarThreads: {
    name: "North Star Threads",
    neighbourhood: "Little Jamaica",
    tags: ["black-owned", "small-local", "eco-friendly", "fair-trade"],
    latitude: 43.6935,
    longitude: -79.4425,
  },
  lakeshoreGoods: {
    name: "Lakeshore Goods Co.",
    neighbourhood: "Leslieville",
    tags: ["veteran-owned", "small-local"],
    latitude: 43.6626,
    longitude: -79.3346,
  },
  ebonyBotanicals: {
    name: "Ebony Botanicals",
    neighbourhood: "The Junction",
    tags: [
      "black-owned",
      "women-owned",
      "small-local",
      "eco-friendly",
      "b-corp",
    ],
    latitude: 43.6655,
    longitude: -79.4673,
  },
  queenWestPaper: {
    name: "Queen West Paper Co.",
    neighbourhood: "Queen West",
    tags: ["lgbtq-owned", "small-local", "eco-friendly"],
    latitude: 43.6465,
    longitude: -79.4097,
  },
  spiceRouteKitchen: {
    name: "Spice Route Kitchen",
    neighbourhood: "Scarborough",
    tags: ["black-owned", "small-local"],
    latitude: 43.7731,
    longitude: -79.2578,
  },
} satisfies Record<string, Business>;

export const sampleProducts: Product[] = [
  {
    id: "p1",
    name: "Speckled stoneware mug",
    category: "Home",
    priceCad: 34,
    emoji: "☕",
    tags: ["handmade"],
    business: businesses.clayAndKiln,
  },
  {
    id: "p2",
    name: "Hand-thrown planter",
    category: "Home",
    priceCad: 48,
    emoji: "🪴",
    tags: ["handmade"],
    business: businesses.clayAndKiln,
  },
  {
    id: "p3",
    name: "Organic cotton tee",
    category: "Clothing",
    priceCad: 42,
    emoji: "👕",
    tags: ["organic", "cruelty-free-vegan"],
    business: businesses.northStarThreads,
  },
  {
    id: "p4",
    name: "Recycled canvas tote",
    category: "Accessories",
    priceCad: 28,
    emoji: "👜",
    tags: ["cruelty-free-vegan"],
    business: businesses.northStarThreads,
  },
  {
    id: "p5",
    name: "Everyday leather sneakers",
    category: "Shoes",
    priceCad: 140,
    emoji: "👟",
    tags: [],
    business: businesses.lakeshoreGoods,
  },
  {
    id: "p6",
    name: "Wool beanie",
    category: "Accessories",
    priceCad: 36,
    emoji: "🧢",
    tags: ["handmade"],
    business: businesses.lakeshoreGoods,
  },
  {
    id: "p7",
    name: "Shea body butter",
    category: "Beauty",
    priceCad: 24,
    emoji: "🧴",
    tags: ["clean-ingredients", "organic"],
    business: businesses.ebonyBotanicals,
  },
  {
    id: "p8",
    name: "Soy wax candle",
    category: "Home",
    priceCad: 30,
    emoji: "🕯️",
    tags: ["cruelty-free-vegan", "clean-ingredients", "handmade"],
    business: businesses.ebonyBotanicals,
  },
  {
    id: "p9",
    name: "Recycled paper notebook",
    category: "Stationery",
    priceCad: 18,
    emoji: "📓",
    tags: ["cruelty-free-vegan"],
    business: businesses.queenWestPaper,
  },
  {
    id: "p10",
    name: "Letterpress greeting cards (set of 5)",
    category: "Stationery",
    priceCad: 22,
    emoji: "💌",
    tags: ["handmade"],
    business: businesses.queenWestPaper,
  },
  {
    id: "p11",
    name: "Scotch bonnet hot sauce",
    category: "Food",
    priceCad: 14,
    emoji: "🌶️",
    tags: ["cruelty-free-vegan", "allergen-friendly"],
    business: businesses.spiceRouteKitchen,
  },
  {
    id: "p12",
    name: "Jerk spice blend",
    category: "Food",
    priceCad: 12,
    emoji: "🧂",
    tags: ["cruelty-free-vegan", "allergen-friendly", "organic"],
    business: businesses.spiceRouteKitchen,
  },
];
