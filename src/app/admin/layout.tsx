// The frame around every admin page (/admin/...).
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "GEMS admin",
  // Ask search engines not to list admin pages.
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/admin" className="font-bold text-gray-900">
            <span className="tracking-[0.3em] text-emerald-700">GEMS</span>{" "}
            admin
          </Link>
          <Link href="/" className="text-sm text-gray-600 hover:text-gray-900">
            View site
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        {children}
      </main>
    </div>
  );
}
