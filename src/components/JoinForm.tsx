"use client";
// The business sign-up form on /join. Runs in the browser so it can add and
// remove products, preview photos and show friendly messages. The actual
// saving happens on the server (src/app/api/join/route.ts), which checks
// everything again.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CATEGORIES,
  MAX_PRODUCTS,
  NEIGHBOURHOODS,
  OTHER_NEIGHBOURHOOD,
} from "@/data/listingOptions";
import { BUSINESS_TAGS, PRODUCT_TAGS, type Tag, type TagId } from "@/data/tags";
import { shrinkPhoto } from "@/lib/shrinkPhoto";

type ProductDraft = {
  key: number; // lets React tell the product boxes apart
  name: string;
  category: string;
  priceCad: string;
  description: string;
  tags: TagId[]; // product filters, e.g. "handmade"
  photo: { file: File; previewUrl: string } | null;
};

type Status =
  | { state: "editing" }
  | { state: "sending"; message: string }
  | { state: "error"; message: string }
  | { state: "done"; photosMissing: number };

const MAX_ORIGINAL_PHOTO_BYTES = 10 * 1024 * 1024;
const LISTING_PHOTO_SIDE_PX = 1200; // big enough for a product card

function emptyProduct(key: number): ProductDraft {
  return {
    key,
    name: "",
    category: "",
    priceCad: "",
    description: "",
    tags: [],
    photo: null,
  };
}

// Shared Tailwind styles for the inputs and labels.
const inputClass =
  "mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200";
const labelClass = "block text-sm font-medium text-gray-800";
const hintClass = "mt-1 text-sm text-gray-500";

export default function JoinForm() {
  const [products, setProducts] = useState<ProductDraft[]>(() => [
    emptyProduct(0),
  ]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ state: "editing" });
  // After the first try, missing photos are shown in red.
  const [triedToSend, setTriedToSend] = useState(false);

  // Remember every photo preview link so we can free them when leaving the page.
  const previewUrls = useRef(new Set<string>());
  useEffect(() => {
    const urls = previewUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function updateProduct(key: number, changes: Partial<ProductDraft>) {
    setProducts((current) =>
      current.map((p) => (p.key === key ? { ...p, ...changes } : p)),
    );
  }

  function setPhoto(key: number, file: File | null) {
    setPhotoError(null);
    const old = products.find((p) => p.key === key)?.photo;
    if (old) {
      URL.revokeObjectURL(old.previewUrl);
      previewUrls.current.delete(old.previewUrl);
    }
    if (!file) {
      updateProduct(key, { photo: null });
      return;
    }
    if (!file.type.startsWith("image/")) {
      setPhotoError("That file isn't a photo. Please choose a JPG or PNG.");
      updateProduct(key, { photo: null });
      return;
    }
    if (file.size > MAX_ORIGINAL_PHOTO_BYTES) {
      setPhotoError("That photo is over 10 MB. Please choose a smaller one.");
      updateProduct(key, { photo: null });
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    previewUrls.current.add(previewUrl);
    updateProduct(key, { photo: { file, previewUrl } });
  }

  // Gives each new product its own number, so React can tell them apart.
  const nextKey = useRef(1);
  function addProduct() {
    const key = nextKey.current++;
    setProducts((current) => [...current, emptyProduct(key)]);
  }

  function removeProduct(key: number) {
    setPhoto(key, null);
    setProducts((current) => current.filter((p) => p.key !== key));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "").trim();

    // An Instagram, a website, or both: never neither.
    if (text("instagram") === "" && text("website") === "") {
      setStatus({
        state: "error",
        message: "Please add your Instagram, your website, or both.",
      });
      const box = document.getElementById("instagram");
      box?.scrollIntoView({ behavior: "smooth", block: "center" });
      box?.focus({ preventScroll: true });
      return;
    }

    // Every product needs a photo. Point the owner to the first one missing.
    setTriedToSend(true);
    const missing = products.findIndex((p) => p.photo === null);
    if (missing !== -1) {
      setStatus({
        state: "error",
        message: `Please add a photo for product ${missing + 1}.`,
      });
      const box = document.getElementById(
        `product-photo-${products[missing].key}`,
      );
      box
        ?.closest("label")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      box?.focus({ preventScroll: true });
      return;
    }

    // Shrink every photo first, so we find unreadable ones before saving anything.
    setStatus({ state: "sending", message: "Preparing your photos…" });
    const smallPhotos: Blob[] = [];
    try {
      for (const product of products) {
        smallPhotos.push(
          await shrinkPhoto(product.photo!.file, LISTING_PHOTO_SIDE_PX),
        );
      }
    } catch {
      setStatus({
        state: "error",
        message:
          "We couldn't read one of the photos. If it's a HEIC photo from an iPhone, try a JPG or PNG instead.",
      });
      return;
    }

    // Send the answers. The server saves them and replies with one upload
    // link per product, in the same order.
    setStatus({ state: "sending", message: "Sending your details…" });
    let uploads: { signedUrl: string }[];
    try {
      const response = await fetch("/api/join", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          company_fax: text("company_fax"), // the spam trap
          businessName: text("businessName"),
          description: text("description"),
          address: text("address"),
          neighbourhood: text("neighbourhood"),
          website: text("website"),
          instagram: text("instagram"),
          ownerName: text("ownerName"),
          contactEmail: text("contactEmail"),
          contactPhone: text("contactPhone"),
          businessTags: fields.getAll("businessTag").map(String),
          certifications: text("certifications"),
          agreed: fields.get("agreed") === "on",
          products: products.map((p) => ({
            name: p.name.trim(),
            category: p.category,
            description: p.description.trim(),
            priceCad: Number(p.priceCad),
            tags: p.tags,
          })),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setStatus({
          state: "error",
          message:
            data?.error ?? "Something went wrong. Please try again later.",
        });
        return;
      }
      uploads = data.uploads;
    } catch {
      setStatus({
        state: "error",
        message:
          "We couldn't reach GEMS. Check your internet connection and try again.",
      });
      return;
    }

    // Upload each photo straight to storage, trying up to 3 times each.
    let failed = 0;
    for (const [i, upload] of uploads.entries()) {
      setStatus({
        state: "sending",
        message: `Uploading photo ${i + 1} of ${uploads.length}…`,
      });
      let uploaded = false;
      for (let attempt = 0; attempt < 3 && !uploaded; attempt++) {
        try {
          const response = await fetch(upload.signedUrl, {
            method: "PUT",
            headers: { "content-type": "image/jpeg", "x-upsert": "false" },
            body: smallPhotos[i],
          });
          uploaded = response.ok;
        } catch {
          // network hiccup: try again
        }
      }
      if (!uploaded) failed++;
    }

    setStatus({ state: "done", photosMissing: failed });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (status.state === "done") {
    return (
      <div
        role="status"
        className="mt-10 rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center"
      >
        <h2 className="text-2xl font-bold text-emerald-900">
          Thanks! Your business has been sent to GEMS.
        </h2>
        <p className="mt-3 text-emerald-900">
          We&apos;ll review it and may email you with questions. It will appear
          on GEMS once it&apos;s approved.
        </p>
        {status.photosMissing > 0 && (
          <p className="mt-3 rounded-lg bg-amber-50 px-4 py-2 text-amber-900">
            {status.photosMissing === 1
              ? "1 photo didn't upload."
              : `${status.photosMissing} photos didn't upload.`}{" "}
            Your details are saved, and GEMS will contact you to get the missing
            photos.
          </p>
        )}
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
        >
          Back to GEMS
        </Link>
      </div>
    );
  }

  const sending = status.state === "sending";

  return (
    <form onSubmit={handleSubmit} className="mt-10 space-y-10 text-left">
      {/* 1. About the business */}
      <fieldset className="space-y-5">
        <legend className="text-xl font-bold text-gray-900">
          About your business
        </legend>
        <div>
          <label htmlFor="businessName" className={labelClass}>
            Business name *
          </label>
          <input
            id="businessName"
            name="businessName"
            required
            maxLength={120}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="description" className={labelClass}>
            Short description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={1000}
            className={inputClass}
          />
          <p className={hintClass}>What you sell and what makes you special.</p>
        </div>
        <div>
          <label htmlFor="address" className={labelClass}>
            Shop address *
          </label>
          <input
            id="address"
            name="address"
            required
            maxLength={300}
            autoComplete="street-address"
            className={inputClass}
          />
          <p className={hintClass}>
            If you only sell online or at markets, write that here.
          </p>
        </div>
        <div>
          <label htmlFor="neighbourhood" className={labelClass}>
            Neighbourhood *
          </label>
          <select
            id="neighbourhood"
            name="neighbourhood"
            required
            defaultValue=""
            className={inputClass}
          >
            <option value="" disabled>
              Choose one…
            </option>
            {NEIGHBOURHOODS.map((n) => (
              <option key={n.name}>{n.name}</option>
            ))}
            <option>{OTHER_NEIGHBOURHOOD}</option>
          </select>
          <p className={hintClass}>
            We use this to show shoppers roughly how far away you are.
          </p>
        </div>
        <fieldset aria-describedby="online-hint">
          <legend className={labelClass}>
            Instagram and website * (at least one)
          </legend>
          <p id="online-hint" className={hintClass}>
            Add your Instagram, your website, or both, so GEMS can confirm your
            business is real. An Instagram account must be active and show your
            products.
          </p>
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="instagram"
                className="block text-sm text-gray-700"
              >
                Instagram handle
              </label>
              <input
                id="instagram"
                name="instagram"
                maxLength={200}
                placeholder="@myshop"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="website" className="block text-sm text-gray-700">
                Website
              </label>
              <input
                id="website"
                name="website"
                maxLength={300}
                placeholder="myshop.ca"
                className={inputClass}
              />
            </div>
          </div>
        </fieldset>
      </fieldset>

      {/* 2. Filters that describe the whole business */}
      <fieldset className="space-y-5">
        <legend className="text-xl font-bold text-gray-900">
          About your business
        </legend>
        <p className="text-sm text-gray-600">
          Shoppers can filter by these. Tick any that apply to your business.
          You&apos;ll also be asked about each product in your catalog.
        </p>
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-semibold">Every business is vetted.</p>
          <p className="mt-1">
            Before your listing goes live, GEMS checks that the filters you tick
            for your business and products are correct. We may contact you for
            proof, such as a certificate. Listings with filters we can&apos;t
            confirm won&apos;t be approved until they&apos;re fixed.
          </p>
        </div>

        <div>
          <p className="font-medium text-gray-900">Ownership</p>
          <p className={hintClass}>
            Tick if the business is majority owned and run by people in that
            community.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {BUSINESS_TAGS.filter((t) => t.group === "Ownership").map((tag) => (
              <TagCheckbox key={tag.id} tag={tag} name="businessTag" />
            ))}
          </div>
        </div>

        <div>
          <p className="font-medium text-gray-900">How you do business</p>
          <div className="mt-3 grid gap-3">
            {BUSINESS_TAGS.filter((t) => t.group === "Business values").map(
              (tag) => (
                <TagCheckbox key={tag.id} tag={tag} name="businessTag" />
              ),
            )}
          </div>
        </div>

        <div>
          <label htmlFor="certifications" className={labelClass}>
            Certifications you hold
          </label>
          <input
            id="certifications"
            name="certifications"
            maxLength={300}
            placeholder="e.g. B Corp, Fairtrade, Canada Organic, Leaping Bunny"
            className={inputClass}
          />
          <p className={hintClass}>Optional. Helps GEMS verify your filters.</p>
        </div>
      </fieldset>

      {/* 3. The catalog: the products the business sells */}
      <fieldset className="space-y-6">
        <legend className="text-xl font-bold text-gray-900">
          Your catalog
        </legend>
        <p className="text-sm text-gray-600">
          Add the products you sell. Each one needs a clear photo, so shoppers
          can see exactly what theycan see what you sell.apos;d be buying.
        </p>
        <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span className="font-semibold">
            You&apos;re free to add as many products as you like.
          </span>{" "}
          The more products in your catalog, the more often your business can
          show up when shoppers search.
        </p>

        {products.map((product, index) => (
          <div
            key={product.key}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">
                Product {index + 1}
              </h3>
              {products.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeProduct(product.key)}
                  className="text-sm font-medium text-gray-600 underline hover:text-gray-900"
                >
                  Remove product {index + 1}
                </button>
              )}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor={`product-name-${product.key}`}
                  className={labelClass}
                >
                  Product name *
                </label>
                <input
                  id={`product-name-${product.key}`}
                  required
                  maxLength={120}
                  value={product.name}
                  onChange={(e) =>
                    updateProduct(product.key, { name: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor={`product-category-${product.key}`}
                  className={labelClass}
                >
                  Category *
                </label>
                <select
                  id={`product-category-${product.key}`}
                  required
                  value={product.category}
                  onChange={(e) =>
                    updateProduct(product.key, { category: e.target.value })
                  }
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
                <label
                  htmlFor={`product-price-${product.key}`}
                  className={labelClass}
                >
                  Price in CAD *
                </label>
                <input
                  id={`product-price-${product.key}`}
                  type="number"
                  required
                  min={0}
                  max={100000}
                  step={0.01}
                  inputMode="decimal"
                  value={product.priceCad}
                  onChange={(e) =>
                    updateProduct(product.key, { priceCad: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor={`product-description-${product.key}`}
                  className={labelClass}
                >
                  Short description
                </label>
                <input
                  id={`product-description-${product.key}`}
                  maxLength={500}
                  value={product.description}
                  onChange={(e) =>
                    updateProduct(product.key, { description: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <fieldset className="sm:col-span-2">
                <legend className={labelClass}>
                  This product is… (tick any that apply)
                </legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {PRODUCT_TAGS.map((tag) => (
                    <TagCheckbox
                      key={tag.id}
                      tag={tag}
                      checked={product.tags.includes(tag.id)}
                      onChange={(checked) =>
                        updateProduct(product.key, {
                          tags: checked
                            ? [...product.tags, tag.id]
                            : product.tags.filter((t) => t !== tag.id),
                        })
                      }
                    />
                  ))}
                </div>
              </fieldset>
              <div className="sm:col-span-2">
                <p className={labelClass}>Photo *</p>
                {product.photo ? (
                  <div className="mt-2 flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image */}
                    <img
                      src={product.photo.previewUrl}
                      alt={`Photo for product ${index + 1}`}
                      className="h-24 w-24 rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhoto(product.key, null)}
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
                      Add a photo of this product
                    </span>
                    <span className="mt-1 text-sm text-gray-500">
                      JPG or PNG, up to 10 MB. Photos help shoppers recognise
                      your product.
                    </span>
                    <input
                      id={`product-photo-${product.key}`}
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        setPhoto(product.key, e.target.files?.[0] ?? null)
                      }
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
        ))}

        {photoError && (
          <p role="alert" className="text-sm text-red-700">
            {photoError}
          </p>
        )}

        {products.length < MAX_PRODUCTS ? (
          <button
            type="button"
            onClick={() => addProduct()}
            className="rounded-full border border-emerald-600 px-5 py-2 font-semibold text-emerald-700 hover:bg-emerald-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200"
          >
            + Add a product to your catalog
          </button>
        ) : (
          <p className="text-sm text-gray-600">
            That&apos;s the most for one sign-up. Send these for review, and
            contact GEMS to add more.
          </p>
        )}
      </fieldset>

      {/* 4. Contact details (private) */}
      <fieldset className="space-y-5">
        <legend className="text-xl font-bold text-gray-900">
          Your contact details
        </legend>
        <p className="text-sm text-gray-600">
          Only GEMS sees these, to contact you about your listing. They&apos;re
          never shown on the site.
        </p>
        <div>
          <label htmlFor="ownerName" className={labelClass}>
            Your name *
          </label>
          <input
            id="ownerName"
            name="ownerName"
            required
            maxLength={120}
            autoComplete="name"
            className={inputClass}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="contactEmail" className={labelClass}>
              Email *
            </label>
            <input
              id="contactEmail"
              name="contactEmail"
              type="email"
              required
              maxLength={200}
              autoComplete="email"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="contactPhone" className={labelClass}>
              Phone
            </label>
            <input
              id="contactPhone"
              name="contactPhone"
              type="tel"
              maxLength={40}
              autoComplete="tel"
              className={inputClass}
            />
          </div>
        </div>
      </fieldset>

      {/* Spam trap: hidden from people (and screen readers); robots fill it in. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <label htmlFor="company_fax">Leave this empty</label>
        <input
          id="company_fax"
          name="company_fax"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          name="agreed"
          required
          className="mt-1 h-5 w-5 accent-emerald-600"
        />
        <span className="text-gray-800">
          I own or manage this business, the details and filters are accurate,
          and I understand GEMS will vet them and may contact me about this
          listing. *
        </span>
      </label>

      {status.state === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-red-800">
          {status.message}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="w-full rounded-full bg-emerald-600 px-8 py-4 text-lg font-semibold text-white shadow-lg transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
      >
        {status.state === "sending" ? status.message : "Send for review"}
      </button>
      <p className="text-sm text-gray-500">* means required.</p>
    </form>
  );
}

// One tick box for a filter, with its label and an optional explanation.
// Business filters are read from the form when it's sent ("name");
// product filters are kept in the product's state ("checked" + "onChange").
function TagCheckbox({
  tag,
  name,
  checked,
  onChange,
}: {
  tag: Tag;
  name?: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        name={name}
        value={tag.id}
        checked={checked}
        onChange={onChange && ((e) => onChange(e.target.checked))}
        className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600"
      />
      <span className="text-gray-800">
        <span className="font-medium">{tag.label}</span>
        {"hint" in tag && (
          <span className="block text-sm text-gray-500">{tag.hint}</span>
        )}
      </span>
    </label>
  );
}
