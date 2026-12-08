"use client";
// The "Add a gem" form in an approved owner's account. Adding one gem:
//   1. shrink the photo in the browser (quicker to upload)
//   2. ask the server for a one-time upload link (startPhotoUpload)
//   3. upload the photo straight to storage with it
//   4. save the gem's details (addGem). The server checks the photo arrived.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { hintClass, inputClass, labelClass } from "@/components/formStyles";
import TagCheckbox from "@/components/TagCheckbox";
import { CATEGORIES } from "@/data/listingOptions";
import { PRODUCT_TAGS, type TagId } from "@/data/tags";
import { shrinkPhoto } from "@/lib/shrinkPhoto";
import { addGem, startPhotoUpload } from "./actions";

const MAX_ORIGINAL_PHOTO_BYTES = 10 * 1024 * 1024;
const LISTING_PHOTO_SIDE_PX = 1200; // big enough for a product card

type Status =
  | { state: "editing" }
  | { state: "sending"; message: string }
  | { state: "error"; message: string }
  | { state: "added"; name: string };

export default function AddGemForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [tags, setTags] = useState<TagId[]>([]);
  const [photo, setPhoto] = useState<{ file: File; previewUrl: string } | null>(
    null,
  );
  const [status, setStatus] = useState<Status>({ state: "editing" });
  const [triedToSend, setTriedToSend] = useState(false);

  // Free the photo preview when it changes or the page closes.
  useEffect(() => {
    return () => {
      if (photo) URL.revokeObjectURL(photo.previewUrl);
    };
  }, [photo]);

  function choosePhoto(file: File | null) {
    if (file && !file.type.startsWith("image/")) {
      setStatus({
        state: "error",
        message: "That file isn't a photo. Please choose a JPG or PNG.",
      });
      return;
    }
    if (file && file.size > MAX_ORIGINAL_PHOTO_BYTES) {
      setStatus({
        state: "error",
        message: "That photo is over 10 MB. Please choose a smaller one.",
      });
      return;
    }
    setStatus({ state: "editing" });
    setPhoto(file ? { file, previewUrl: URL.createObjectURL(file) } : null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "").trim();

    setTriedToSend(true);
    if (!photo) {
      setStatus({ state: "error", message: "Please add a photo of this gem." });
      document.getElementById("gem-photo")?.focus();
      return;
    }

    setStatus({ state: "sending", message: "Preparing your photo…" });
    let small: Blob;
    try {
      small = await shrinkPhoto(photo.file, LISTING_PHOTO_SIDE_PX);
    } catch {
      setStatus({
        state: "error",
        message:
          "We couldn't read that photo. If it's a HEIC photo from an iPhone, try a JPG or PNG instead.",
      });
      return;
    }

    try {
      setStatus({ state: "sending", message: "Uploading your photo…" });
      const upload = await startPhotoUpload();
      if (!upload.ok) {
        setStatus({ state: "error", message: upload.error });
        return;
      }
      let uploaded = false;
      for (let attempt = 0; attempt < 3 && !uploaded; attempt++) {
        try {
          const response = await fetch(upload.signedUrl, {
            method: "PUT",
            headers: { "content-type": "image/jpeg", "x-upsert": "false" },
            body: small,
          });
          uploaded = response.ok;
        } catch {
          // network hiccup: try again
        }
      }
      if (!uploaded) {
        setStatus({
          state: "error",
          message:
            "Your photo didn't upload. Check your internet connection and try again.",
        });
        return;
      }

      setStatus({ state: "sending", message: "Saving your gem…" });
      const name = text("name");
      const result = await addGem({
        name,
        category: text("category"),
        description: text("description"),
        priceCad: Number(text("priceCad")),
        tags,
        photoPath: upload.path,
      });
      if (!result.ok) {
        setStatus({ state: "error", message: result.error });
        return;
      }
      // Clear the form for the next gem, and reload the list below.
      formRef.current?.reset();
      setTags([]);
      setPhoto(null);
      setTriedToSend(false);
      setStatus({ state: "added", name });
      router.refresh();
    } catch {
      setStatus({
        state: "error",
        message:
          "We couldn't reach GEMS. Check your internet connection and try again.",
      });
    }
  }

  const sending = status.state === "sending";
  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
    >
      <h3 className="text-lg font-semibold text-gray-900">Add a gem</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="gem-name" className={labelClass}>
            Product name *
          </label>
          <input
            id="gem-name"
            name="name"
            required
            maxLength={120}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="gem-category" className={labelClass}>
            Category *
          </label>
          <select
            id="gem-category"
            name="category"
            required
            defaultValue=""
            className={inputClass}
          >
            <option value="" disabled>
              Choose one…
            </option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="gem-price" className={labelClass}>
            Price in CAD *
          </label>
          <input
            id="gem-price"
            name="priceCad"
            type="number"
            required
            min={0}
            max={100000}
            step={0.01}
            inputMode="decimal"
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="gem-description" className={labelClass}>
            Short description
          </label>
          <input
            id="gem-description"
            name="description"
            maxLength={500}
            className={inputClass}
          />
        </div>
        <fieldset className="sm:col-span-2">
          <legend className={labelClass}>
            This product is… (tick any that apply)
          </legend>
          <p className={hintClass}>
            GEMS may check these too, and remove any that aren&apos;t accurate.
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {PRODUCT_TAGS.map((tag) => (
              <TagCheckbox
                key={tag.id}
                tag={tag}
                checked={tags.includes(tag.id)}
                onChange={(checked) =>
                  setTags((current) =>
                    checked
                      ? [...current, tag.id]
                      : current.filter((t) => t !== tag.id),
                  )
                }
              />
            ))}
          </div>
        </fieldset>
        <div className="sm:col-span-2">
          <p className={labelClass}>Photo *</p>
          {photo ? (
            <div className="mt-2 flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image */}
              <img
                src={photo.previewUrl}
                alt="Your chosen photo"
                className="h-24 w-24 rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={() => choosePhoto(null)}
                className="text-sm font-medium text-gray-600 underline hover:text-gray-900"
              >
                Remove photo
              </button>
            </div>
          ) : (
            // The whole dashed box is a label, so clicking anywhere on it
            // opens the photo picker. The real file input is invisible
            // ("sr-only") but still works with the keyboard.
            <label
              className={`mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 ${
                triedToSend
                  ? "border-red-400 bg-red-50/50"
                  : "border-emerald-300 bg-emerald-50/50"
              } text-center transition hover:border-emerald-500 hover:bg-emerald-50 focus-within:ring-4 focus-within:ring-emerald-200`}
            >
              <span aria-hidden="true" className="text-3xl">
                📷
              </span>
              <span className="mt-2 font-semibold text-emerald-800">
                Add a photo of this gem
              </span>
              <span className="mt-1 text-sm text-gray-500">
                JPG or PNG, up to 10 MB. Shoppers search by photo, so a clear
                one helps them find you.
              </span>
              <input
                id="gem-photo"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  choosePhoto(e.target.files?.[0] ?? null);
                  e.target.value = ""; // lets them pick the same file again
                }}
                className="sr-only"
              />
            </label>
          )}
        </div>
      </div>

      {status.state === "error" && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-red-800"
        >
          {status.message}
        </p>
      )}
      {status.state === "added" && (
        <p
          role="status"
          className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-emerald-900"
        >
          “{status.name}” is in your catalog. Add another?
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="mt-5 rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 disabled:cursor-wait disabled:opacity-70"
      >
        {status.state === "sending" ? status.message : "Add to my catalog"}
      </button>
    </form>
  );
}
