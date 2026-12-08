// /admin/businesses/<id>: everything about one business, and the review form.
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { tagLabel } from "@/data/tags";
import { requireAdmin } from "@/lib/auth";
import { getBusiness, type BusinessDetails } from "@/lib/adminData";
import { formatDate } from "@/lib/formatDate";
import { deleteBusiness, reviewBusiness } from "../../actions";
import DeleteButton from "./DeleteButton";

type Props = { params: Promise<{ id: string }> };

export default function ReviewPage({ params }: Props) {
  return (
    <>
      <Link
        href="/admin"
        className="text-sm font-medium text-emerald-700 hover:underline"
      >
        ← All businesses
      </Link>
      <Suspense fallback={<p className="mt-8 text-gray-600">Loading…</p>}>
        <BusinessReview params={params} />
      </Suspense>
    </>
  );
}

const formatPrice = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
}).format;

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-900",
  approved: "bg-emerald-100 text-emerald-900",
  rejected: "bg-red-100 text-red-900",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const cardClass = "mt-4 rounded-2xl border border-gray-200 bg-white p-6";
const headingClass = "text-lg font-bold text-gray-900";
const buttonLinkClass =
  "inline-block rounded-full border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200";

async function BusinessReview({ params }: Props) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const business = await getBusiness(id);
  if (!business) notFound();

  const missingPhotos = business.products.filter((p) => !p.photoUrl).length;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold text-gray-900">{business.name}</h1>
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold capitalize ${STATUS_STYLES[business.status]}`}
        >
          {business.status}
        </span>
      </div>
      <p className="mt-1 text-sm text-gray-600">
        Applied {formatDate(business.created_at)}
        {business.reviewed_at &&
          ` · last reviewed ${formatDate(business.reviewed_at)}`}
      </p>

      {/* 1. Is the business real? */}
      <section className={cardClass}>
        <h2 className={headingClass}>Check they&apos;re real</h2>
        <p className="mt-1 text-sm text-gray-600">
          Make sure the account is active and shows real products they make or
          sell.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {business.instagram && (
            <a
              href={`https://www.instagram.com/${business.instagram}/`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonLinkClass}
            >
              Open Instagram @{business.instagram} ↗
            </a>
          )}
          {business.website && (
            <a
              href={business.website}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonLinkClass}
            >
              Open website ↗
            </a>
          )}
          {!business.instagram && !business.website && (
            <p className="text-sm text-red-700">
              No Instagram or website given.
            </p>
          )}
        </div>
        {business.website && (
          <p className="mt-2 break-all text-sm text-gray-500">
            {business.website}
          </p>
        )}
      </section>

      {/* 2. Their story, from the application. Shown on their page once approved. */}
      <section className={cardClass}>
        <h2 className={headingClass}>Their story</h2>
        <p className="mt-1 text-sm text-gray-600">
          Use this to check the filters they ticked (for example, who owns the
          business). It appears on their public page once approved.
        </p>
        <dl className="mt-3 space-y-4 text-sm">
          {[
            ["About them and their business", business.description],
            ["How it started", business.origin],
            ["Their purpose", business.purpose],
          ].map(([label, text]) => (
            <div key={label}>
              <dt className="font-medium text-gray-600">{label}</dt>
              <dd className="mt-1 whitespace-pre-line text-gray-900">
                {text || "—"}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 3. Details */}
      <section className={cardClass}>
        <h2 className={headingClass}>Details</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="font-medium text-gray-600">Page</dt>
          <dd className="text-gray-900">
            {business.status === "approved" ? (
              <Link
                href={`/shops/${business.slug}`}
                className="text-emerald-700 underline"
              >
                /shops/{business.slug}
              </Link>
            ) : (
              <>/shops/{business.slug} (goes live when you approve)</>
            )}
          </dd>
          <dt className="font-medium text-gray-600">Address</dt>
          <dd className="text-gray-900">{business.address}</dd>
          <dt className="font-medium text-gray-600">Neighbourhood</dt>
          <dd className="text-gray-900">{business.neighbourhood}</dd>
          <dt className="font-medium text-gray-600">Certifications</dt>
          <dd className="text-gray-900">{business.certifications || "—"}</dd>
        </dl>
      </section>

      {/* 4. Contact details: private, only for GEMS */}
      <section className={cardClass}>
        <h2 className={headingClass}>Contact (private)</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="font-medium text-gray-600">Owner</dt>
          <dd className="text-gray-900">{business.owner_name}</dd>
          <dt className="font-medium text-gray-600">
            {business.owner_user_id ? "Email (their login)" : "Email"}
          </dt>
          <dd>
            <a
              href={`mailto:${business.contact_email}`}
              className="text-emerald-700 underline"
            >
              {business.contact_email}
            </a>
          </dd>
          <dt className="font-medium text-gray-600">Phone</dt>
          <dd className="text-gray-900">{business.contact_phone || "—"}</dd>
        </dl>
        {!business.owner_user_id && (
          <p className="mt-3 text-sm text-amber-800">
            No owner login: this business signed up before applications, so its
            owner can&apos;t log in to add gems.
          </p>
        )}
      </section>

      {/* 5. The catalog */}
      <section className={cardClass}>
        <h2 className={headingClass}>Catalog ({business.products.length})</h2>
        {business.products.length === 0 && (
          <p className="mt-2 text-sm text-gray-600">
            No gems yet. Once you approve them, the owner adds gems from their
            account.
          </p>
        )}
        {missingPhotos > 0 && (
          <p className="mt-2 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900">
            {missingPhotos === 1 ? "1 photo is" : `${missingPhotos} photos are`}{" "}
            missing (the upload didn&apos;t finish). You may want to ask the
            owner for them.
          </p>
        )}
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {business.products.map((product) => (
            <li
              key={product.id}
              className="rounded-xl border border-gray-200 p-3"
            >
              {product.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- a stored photo, shown as is
                <img
                  src={product.photoUrl}
                  alt={product.name}
                  className="aspect-square w-full rounded-lg bg-gray-100 object-cover"
                />
              ) : (
                <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-amber-50 text-sm font-medium text-amber-900">
                  Photo missing
                </div>
              )}
              <p className="mt-3 font-semibold text-gray-900">{product.name}</p>
              <p className="text-sm text-gray-600">
                {product.category} · {formatPrice(product.price_cad)}
              </p>
              {product.description && (
                <p className="mt-1 text-sm text-gray-700">
                  {product.description}
                </p>
              )}
              <TagList tags={product.tags} />
            </li>
          ))}
        </ul>
      </section>

      {/* 6. The decision */}
      <ReviewForm business={business} />

      {/* 7. Delete */}
      <section className="mt-10 rounded-2xl border border-red-200 bg-white p-6">
        <h2 className="text-lg font-bold text-red-800">Delete</h2>
        <p className="mt-1 text-sm text-gray-600">
          Permanently removes this business, its gems, photos and owner login.
          Use this for test sign-ups and spam. To turn down a real business, use
          Reject instead.
        </p>
        <form action={deleteBusiness} className="mt-4">
          <input type="hidden" name="businessId" value={business.id} />
          <DeleteButton businessName={business.name} />
        </form>
      </section>
    </>
  );
}

function TagList({ tags }: { tags: BusinessDetails["tags"] }) {
  if (tags.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <li
          key={tag}
          className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-900"
        >
          {tagLabel(tag)}
        </li>
      ))}
    </ul>
  );
}

function ReviewForm({ business }: { business: BusinessDetails }) {
  return (
    <form action={reviewBusiness} className={cardClass}>
      <input type="hidden" name="businessId" value={business.id} />
      <h2 className={headingClass}>Your review</h2>

      <fieldset className="mt-4">
        <legend className="font-medium text-gray-900">
          Business filters: tick each one you&apos;ve confirmed
        </legend>
        {business.tags.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">
            No business filters ticked by the owner.
          </p>
        ) : (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {business.tags.map((tag) => (
              <label
                key={tag}
                className="flex cursor-pointer items-center gap-3"
              >
                <input
                  type="checkbox"
                  name="verifiedTag"
                  value={tag}
                  defaultChecked={business.verified_tags.includes(tag)}
                  className="h-5 w-5 accent-emerald-600"
                />
                <span className="text-gray-800">{tagLabel(tag)}</span>
              </label>
            ))}
          </div>
        )}
        <p className="mt-3 text-sm text-gray-500">
          Only the filters you tick are shown on their page, marked
          &ldquo;Verified by GEMS&rdquo;. Product filters (vegan, handmade, …)
          are shown on each gem above.
        </p>
      </fieldset>

      <div className="mt-5">
        <label htmlFor="adminNotes" className="block font-medium text-gray-900">
          Notes (only you see these)
        </label>
        <textarea
          id="adminNotes"
          name="adminNotes"
          rows={3}
          maxLength={2000}
          defaultValue={business.admin_notes ?? ""}
          placeholder="e.g. Emailed for B Corp certificate on Dec 8"
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        />
      </div>

      <p className="mt-5 text-sm text-gray-600">
        Approving makes their page live and lets them add gems. Rejecting (or
        moving back to pending) takes their page down again.
      </p>

      {/* Each button sends the form with a different "decision". */}
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="submit"
          name="decision"
          value="approved"
          className="rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
        >
          Approve
        </button>
        <button
          type="submit"
          name="decision"
          value="rejected"
          className="rounded-full border border-red-600 px-6 py-3 font-semibold text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-200"
        >
          Reject
        </button>
        <button
          type="submit"
          name="decision"
          value="pending"
          className="rounded-full border border-gray-300 px-6 py-3 font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-gray-200"
        >
          Save, keep pending
        </button>
      </div>
    </form>
  );
}
