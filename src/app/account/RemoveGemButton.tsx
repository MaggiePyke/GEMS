"use client";
// A "Remove" button that asks "are you sure?" before removing a gem.
import { useFormStatus } from "react-dom";

export default function RemoveGemButton({ name }: { name: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (!confirm(`Remove "${name}" from your catalog?`)) {
          event.preventDefault();
        }
      }}
      className="text-sm font-medium text-red-700 underline hover:text-red-900 disabled:opacity-60"
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}
