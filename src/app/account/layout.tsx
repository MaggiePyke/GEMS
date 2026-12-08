// The frame around every business owner page (/account/...).
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Your business · GEMS",
  // Ask search engines not to list account pages.
  robots: { index: false, follow: false },
};

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/account" className="font-bold text-gray-900">
            <span className="tracking-[0.3em] text-emerald-700">GEMS</span> for
            businesses
          </Link>
          <Link href="/" className="text-sm text-gray-600 hover:text-gray-900">
            View site
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
        {children}
      </main>
    </div>
  );
}
