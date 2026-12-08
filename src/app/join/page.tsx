// The page at /join, where Toronto business owners sign up for GEMS.
import type { Metadata } from "next";
import Link from "next/link";
import JoinForm from "@/components/JoinForm";

export const metadata: Metadata = {
  title: "List your business · GEMS",
  description:
    "Own a shop in Toronto? Add your business and products to GEMS so local shoppers can find you.",
};

export default function JoinPage() {
  return (
    <main className="flex flex-1 flex-col items-center bg-gradient-to-b from-emerald-50 to-white px-6 py-16">
      <div className="w-full max-w-2xl">
        <Link
          href="/"
          className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-700"
        >
          GEMS
        </Link>
        <h1 className="mt-6 text-4xl font-bold tracking-tight text-gray-900">
          List your Toronto business
        </h1>
        <p className="mt-4 text-lg text-gray-600">
          GEMS helps shoppers find local alternatives to things they love. Tell
          us about your shop and build your catalog. We review every business
          before it appears on the site. It&apos;s free.
        </p>
        <JoinForm />
      </div>
    </main>
  );
}
