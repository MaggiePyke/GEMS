// /admin: every business that has signed up, grouped by status.
import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/adminAuth";
import { listBusinesses, type BusinessSummary } from "@/lib/adminData";
import { formatDate } from "@/lib/formatDate";
import { logOut } from "./actions";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function AdminHomePage({ searchParams }: Props) {
  return (
    <>
      <h1 className="text-3xl font-bold text-gray-900">Businesses</h1>
      {/* The list depends on who's logged in, so it loads in its own step. */}
      <Suspense fallback={<p className="mt-8 text-gray-600">Loading…</p>}>
        <BusinessList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const UPDATED_MESSAGES: Record<string, string> = {
  approved: "Business approved.",
  rejected: "Business rejected.",
  pending: "Business moved back to pending.",
  deleted: "Business deleted.",
};

const SECTIONS = [
  { status: "pending", title: "Waiting for review" },
  { status: "approved", title: "Approved" },
  { status: "rejected", title: "Rejected" },
] as const;

async function BusinessList({ searchParams }: Props) {
  const email = await requireAdmin();
  const { updated } = await searchParams;
  const businesses = await listBusinesses();
  const message =
    typeof updated === "string" ? UPDATED_MESSAGES[updated] : undefined;

  return (
    <>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-600">
        <span>Logged in as {email}</span>
        <form action={logOut}>
          <button
            type="submit"
            className="font-medium underline hover:text-gray-900"
          >
            Log out
          </button>
        </form>
      </div>

      {message && (
        <p
          role="status"
          className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 text-emerald-900"
        >
          {message}
        </p>
      )}

      {SECTIONS.map(({ status, title }) => {
        const inSection = businesses.filter((b) => b.status === status);
        return (
          <section
            key={status}
            className="mt-10"
            aria-labelledby={`${status}-heading`}
          >
            <h2
              id={`${status}-heading`}
              className="text-xl font-bold text-gray-900"
            >
              {title} ({inSection.length})
            </h2>
            {inSection.length === 0 ? (
              <p className="mt-3 text-gray-500">None.</p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                {inSection.map((business) => (
                  <BusinessRow key={business.id} business={business} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </>
  );
}

function BusinessRow({ business }: { business: BusinessSummary }) {
  const productCount = business.products[0]?.count ?? 0;
  return (
    <li>
      <Link
        href={`/admin/businesses/${business.id}`}
        className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 hover:bg-gray-50 focus:outline-none focus-visible:bg-emerald-50"
      >
        <div>
          <p className="font-semibold text-gray-900">{business.name}</p>
          <p className="text-sm text-gray-600">
            {business.neighbourhood} · {productCount}{" "}
            {productCount === 1 ? "product" : "products"} · signed up{" "}
            {formatDate(business.created_at)}
          </p>
        </div>
        <span className="text-sm font-semibold text-emerald-700">Review →</span>
      </Link>
    </li>
  );
}
