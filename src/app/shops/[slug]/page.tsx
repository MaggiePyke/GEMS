// /shops/<page address>: a business's public page on GEMS. Only APPROVED
// businesses have one; anything else shows "page not found". Contact details
// are never shown here.
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { tagLabel } from "@/data/tags";
import { getPublicBusiness } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };

export default function ShopPage({ params }: Props) {
  return (
    <main className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50 to-white px-6 py-12">
      <div className="mx-auto w-full max-w-5xl">
        <Link
          href="/"
          className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-700"
        >
          GEMS
        </Link>
        <Suspense fallback={<p className="mt-8 text-gray-600">Loading…</p>}>
          <Shop params={params} />
        </Suspense>
      </div>
    </main>
  );
}

const formatPrice = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
}).format;

async function Shop({ params }: Props) {
  // Read fresh for every visit, so approvals and new gems show straight away.
  await connection();
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) notFound();
  const business = await getPublicBusiness(slug);
  if (!business) notFound();

  // Only filters GEMS has checked are shown.
  const verified = business.tags.filter((t) =>
    business.verified_tags.includes(t),
  );
  const story = [
    ["About us", business.description],
    ["How it started", business.origin],
    ["Our purpose", business.purpose],
  ].filter(([, text]) => text);

  return (
    <>
      <header className="mt-6">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900">
          {business.name}
        </h1>
        <p className="mt-2 text-gray-600">{business.neighbourhood}, Toronto</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {business.instagram && (
            <a
              href={`https://www.instagram.com/${business.instagram}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Instagram @{business.instagram} ↗
            </a>
          )}
          {business.website && (
            <a
              href={business.website}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Website ↗
            </a>
          )}
        </div>
        {verified.length > 0 && (
          <ul
            aria-label="Verified by GEMS"
            className="mt-5 flex flex-wrap gap-2"
          >
            {verified.map((tag) => (
              <li
                key={tag}
                className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-900"
              >
                <span aria-hidden="true">✓ </span>
                {tagLabel(tag)}
              </li>
            ))}
          </ul>
        )}
        {verified.length > 0 && (
          <p className="mt-2 text-xs text-gray-500">
            ✓ Verified by GEMS
            {business.certifications &&
              ` · Certifications: ${business.certifications}`}
          </p>
        )}
      </header>

      {story.length > 0 && (
        <section className="mt-10 grid gap-6 md:grid-cols-3">
          {story.map(([heading, text]) => (
            <div
              key={heading}
              className="rounded-2xl border border-gray-200 bg-white p-6"
            >
              <h2 className="font-semibold text-gray-900">{heading}</h2>
              <p className="mt-2 whitespace-pre-line text-gray-700">{text}</p>
            </div>
          ))}
        </section>
      )}

      <section className="mt-12">
        <h2 className="text-2xl font-bold text-gray-900">Gems</h2>
        {business.products.length === 0 ? (
          <p className="mt-3 text-gray-600">
            No gems here yet. Check back soon!
          </p>
        ) : (
          <ul className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {business.products.map((product) => (
              <li
                key={product.id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- photos come from Supabase storage */}
                <img
                  src={product.photoUrl!}
                  alt={product.name}
                  className="aspect-square w-full bg-gray-100 object-cover"
                />
                <div className="p-4">
                  <p className="font-semibold text-gray-900">{product.name}</p>
                  <p className="text-sm text-gray-600">
                    {product.category} · {formatPrice(product.price_cad)}
                  </p>
                  {product.description && (
                    <p className="mt-2 text-sm text-gray-700">
                      {product.description}
                    </p>
                  )}
                  {product.tags.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {product.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-900"
                        >
                          {tagLabel(tag)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
