// The page at /join, where Toronto businesses apply to be on GEMS.
import type { Metadata } from "next";
import Link from "next/link";
import JoinForm from "@/components/JoinForm";

export const metadata: Metadata = {
  title: "Apply to GEMS",
  description:
    "Own a shop in Toronto? Apply to be on GEMS so local shoppers can find you.",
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
          Apply to be on GEMS
        </h1>
        <p className="mt-4 text-lg text-gray-600">
          GEMS helps shoppers find local alternatives to things they love. Tell
          us about your Toronto business and its story. We review every
          application, and once you&apos;re approved, your business gets its own
          page on GEMS and you can add your gems (your products). It&apos;s
          free.
        </p>
        <p className="mt-4 text-gray-600">
          Already applied?{" "}
          <Link
            href="/account/login"
            className="font-semibold text-emerald-700 underline hover:text-emerald-900"
          >
            Log in
          </Link>
        </p>
        <JoinForm />
      </div>
    </main>
  );
}
