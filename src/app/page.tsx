// This is the home page. In Next.js, the file at src/app/page.tsx
// is what people see when they visit the root of your site ("/").
// The classNames (e.g. "text-4xl", "bg-emerald-600") are Tailwind CSS
// utility classes — each one applies a small piece of styling.

import Link from "next/link";
import PhotoUpload from "@/components/PhotoUpload";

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
        Toronto shops that match what matters to you: who owns them, how
        they&apos;re made, your budget, and how close they are to home.
      </p>

      {/* The photo upload area lives in its own file: src/components/PhotoUpload.tsx */}
      <PhotoUpload />

      {/* For shop owners: links to apply (/join) and to log in (/account) */}
      <p className="mt-16 text-gray-600">
        Own a shop in Toronto?{" "}
        <Link
          href="/join"
          className="font-semibold text-emerald-700 underline hover:text-emerald-900"
        >
          Apply to be on GEMS
        </Link>
        <span aria-hidden="true"> · </span>
        <Link
          href="/account"
          className="text-emerald-700 underline hover:text-emerald-900"
        >
          Business login
        </Link>
      </p>
    </main>
  );
}
