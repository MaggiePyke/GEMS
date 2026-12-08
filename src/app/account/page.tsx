// /account: a business owner's home on GEMS. What they see depends on where
// their application is:
//   - waiting for review: a "we're reviewing it" message
//   - not approved: a message
//   - approved: a link to their live page, and their catalog, where they add
//     and remove gems (products)
import { Suspense } from "react";
import Link from "next/link";
import { tagLabel } from "@/data/tags";
import { requireOwner } from "@/lib/auth";
import { getOwnerBusiness } from "@/lib/catalog";
import { formatDate } from "@/lib/formatDate";
import { logOut, removeGem } from "./actions";
import AddGemForm from "./AddGemForm";
import RemoveGemButton from "./RemoveGemButton";

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="text-gray-600">Loading…</p>}>
      <AccountHome />
    </Suspense>
  );
}

async function AccountHome() {
  const user = await requireOwner();
  const business = await getOwnerBusiness(user.id);

  const logOutForm = (
    <form action={logOut} className="mt-12">
      <button
        type="submit"
        className="text-sm font-medium text-gray-600 underline hover:text-gray-900"
      >
        Log out ({user.email})
      </button>
    </form>
  );

  if (!business) {
    return (
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Your business</h1>
        <p className="mt-4 text-gray-700">
          There&apos;s no application linked to this login.{" "}
          <Link
            href="/join"
            className="font-semibold text-emerald-700 underline hover:text-emerald-900"
          >
            Apply to be on GEMS
          </Link>
        </p>
        {logOutForm}
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900">{business.name}</h1>

      {business.status === "pending" && (
        <div
          role="status"
          className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900"
        >
          <h2 className="text-xl font-semibold">
            We&apos;re reviewing your application
          </h2>
          <p className="mt-2">
            You applied on {formatDate(business.created_at)}. GEMS checks every
            business and its filters, and may contact you at {user.email} with
            questions. Once you&apos;re approved, your business page goes live
            and you can add your gems here.
          </p>
        </div>
      )}

      {business.status === "rejected" && (
        <div
          role="status"
          className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 text-gray-800"
        >
          <h2 className="text-xl font-semibold">
            Your application wasn&apos;t approved
          </h2>
          <p className="mt-2">
            GEMS couldn&apos;t approve your application as it is. If you
            haven&apos;t heard from us, or think this is a mistake, please get
            in touch with GEMS.
          </p>
        </div>
      )}

      {business.status === "approved" && (
        <>
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
            <h2 className="text-xl font-semibold">You&apos;re approved!</h2>
            <p className="mt-2">
              Your business page is live. Shoppers can find the gems you add
              below.
            </p>
            <Link
              href={`/shops/${business.slug}`}
              className="mt-4 inline-block rounded-full bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
            >
              View your page
            </Link>
          </div>

          <section className="mt-10">
            <h2 className="text-2xl font-bold text-gray-900">Your catalog</h2>
            <p className="mt-3 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <span className="font-semibold">
                You&apos;re free to add as many gems as you like.
              </span>{" "}
              The more gems in your catalog, the more often your business can
              show up when shoppers search.
            </p>
            <AddGemForm />

            <h3 className="mt-10 text-lg font-semibold text-gray-900">
              {business.products.length === 0
                ? "No gems yet. Add your first one above."
                : business.products.length === 1
                  ? "1 gem in your catalog"
                  : `${business.products.length} gems in your catalog`}
            </h3>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {business.products.map((product) => (
                <li
                  key={product.id}
                  className="flex gap-4 rounded-xl border border-gray-200 bg-white p-4"
                >
                  {product.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- photos come from Supabase storage
                    <img
                      src={product.photoUrl}
                      alt={product.name}
                      className="h-24 w-24 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-gray-100 p-2 text-center text-xs text-gray-500">
                      Photo missing: not shown to shoppers
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-900">
                      {product.name}
                    </p>
                    <p className="text-sm text-gray-600">
                      {product.category} · $
                      {Number(product.price_cad).toFixed(2)}
                    </p>
                    {product.tags.length > 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        {product.tags.map(tagLabel).join(" · ")}
                      </p>
                    )}
                    <form action={removeGem} className="mt-2">
                      <input
                        type="hidden"
                        name="productId"
                        value={product.id}
                      />
                      <RemoveGemButton name={product.name} />
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {logOutForm}
    </div>
  );
}
