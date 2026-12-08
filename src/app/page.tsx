// This is the home page. In Next.js, the file at src/app/page.tsx
// is what people see when they visit the root of your site ("/").
// The classNames (e.g. "text-4xl", "bg-emerald-600") are Tailwind CSS
// utility classes — each one applies a small piece of styling.

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-gradient-to-b from-emerald-50 to-white px-6 py-24 text-center">
      {/* Brand name */}
      <p className="mb-6 text-sm font-semibold uppercase tracking-[0.3em] text-emerald-700">
        GEMS
      </p>

      {/* Headline */}
      <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-gray-900 sm:text-6xl">
        Find hidden gems from local Toronto businesses
      </h1>

      {/* Short description */}
      <p className="mt-6 max-w-xl text-lg leading-8 text-gray-600">
        Snap a photo of something you love. GEMS finds similar products from
        Toronto shops that match what matters to you: Black-owned,
        eco-certified, within your budget, and close to home.
      </p>

      {/* Placeholder button: it doesn't do anything yet.
          We'll connect it to real photo uploads in a later step. */}
      <button
        type="button"
        className="mt-10 rounded-full bg-emerald-600 px-8 py-4 text-lg font-semibold text-white shadow-md transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
      >
        Upload a photo
      </button>

      <p className="mt-4 text-sm text-gray-400">Photo search coming soon</p>
    </main>
  );
}
