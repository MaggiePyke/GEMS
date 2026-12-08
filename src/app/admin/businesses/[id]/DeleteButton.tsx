"use client";
// A delete button that asks "Are you sure?" first, because deleting can't be undone.
export default function DeleteButton({
  businessName,
}: {
  businessName: string;
}) {
  return (
    <button
      type="submit"
      onClick={(event) => {
        if (
          !window.confirm(
            `Delete "${businessName}" with all its products and photos? This can't be undone.`,
          )
        ) {
          event.preventDefault();
        }
      }}
      className="rounded-full border border-red-600 px-5 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-200"
    >
      Delete business
    </button>
  );
}
