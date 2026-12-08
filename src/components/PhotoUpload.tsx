"use client";
// "use client" tells Next.js this component runs in the visitor's browser.
// It needs to, because it reacts to clicks and reads the photo they choose.

import { useEffect, useRef, useState } from "react";
import ProductResults from "@/components/ProductResults";
import { sampleProducts } from "@/data/sampleProducts";

// Largest photo we accept: 10 MB. Phone photos are usually 2–5 MB.
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export default function PhotoUpload() {
  // "State" is data the component remembers. When it changes, React redraws the page.
  // For the chosen photo we keep its name and a temporary link used to show it.
  const [photo, setPhoto] = useState<{
    name: string;
    previewUrl: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // A "ref" lets us reach the hidden file picker so our nice button can open it.
  const fileInputRef = useRef<HTMLInputElement>(null);

  // When the photo is replaced or removed (or the visitor leaves the page),
  // throw away the old temporary link so it doesn't keep using memory.
  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.previewUrl);
  }, [photo]);

  function openPicker() {
    fileInputRef.current?.click();
  }

  function handleFileChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset the picker so choosing the same file again still triggers a change.
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError(
        "That file isn't a photo. Please choose an image (JPG, PNG, HEIC…).",
      );
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError("That photo is over 10 MB. Please choose a smaller one.");
      return;
    }

    setError(null);
    setPhoto({ name: file.name, previewUrl: URL.createObjectURL(file) });
  }

  function removePhoto() {
    setPhoto(null);
    setError(null);
  }

  // <> ... </> is a "fragment": it groups elements without adding an extra box.
  return (
    <>
      <div className="mt-10 flex w-full max-w-md flex-col items-center">
        {/* The real file picker. It's hidden because browsers make it look plain;
          our button below opens it instead. accept="image/*" means photos only,
          and on phones it offers "Take Photo" or "Photo Library". */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChosen}
          className="hidden"
          aria-label="Choose a photo"
        />

        {photo ? (
          // A photo has been chosen: show it.
          <div className="flex w-full flex-col items-center">
            {/* We use a plain <img> because the preview is a temporary link on this device. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.previewUrl}
              alt="Your chosen product photo"
              className="max-h-80 w-full rounded-2xl border border-gray-200 bg-white object-contain shadow-md"
            />
            <p className="mt-3 max-w-full truncate text-sm text-gray-500">
              {photo.name}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={openPicker}
                className="rounded-full border border-emerald-600 px-6 py-3 font-semibold text-emerald-700 transition hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
              >
                Choose a different photo
              </button>
              <button
                type="button"
                onClick={removePhoto}
                className="rounded-full px-6 py-3 font-semibold text-gray-500 transition hover:bg-gray-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-gray-300"
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          // No photo yet: show the upload button.
          <>
            <button
              type="button"
              onClick={openPicker}
              className="rounded-full bg-emerald-600 px-8 py-4 text-lg font-semibold text-white shadow-md transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
            >
              Upload a photo
            </button>
            <p className="mt-4 text-sm text-gray-400">
              JPG, PNG or HEIC, up to 10 MB
            </p>
          </>
        )}

        {/* Error message, if any. role="alert" makes screen readers announce it. */}
        {error && (
          <p role="alert" className="mt-4 text-sm font-medium text-red-600">
            {error}
          </p>
        )}
      </div>

      {/* Once a photo is chosen, show the (sample) results underneath. */}
      {photo && <ProductResults products={sampleProducts} />}
    </>
  );
}
