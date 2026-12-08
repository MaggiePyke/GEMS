"use client";
// The application form on /join. A business applies to be on GEMS here: they
// create their login, tell us about the business and its story, and tick the
// filters that describe it. Products ("gems") come later: only once GEMS has
// approved the application can the owner log in and add them.
// The actual saving happens on the server (src/app/api/join/route.ts), which
// checks everything again.

import { useState } from "react";
import Link from "next/link";
import {
  MIN_PASSWORD_LENGTH,
  NEIGHBOURHOODS,
  OTHER_NEIGHBOURHOOD,
} from "@/data/listingOptions";
import { BUSINESS_TAGS } from "@/data/tags";
import { hintClass, inputClass, labelClass } from "./formStyles";
import TagCheckbox from "./TagCheckbox";

type Status =
  | { state: "editing" }
  | { state: "sending" }
  | { state: "error"; message: string }
  | { state: "done" };

// Moves the screen to a box and puts the cursor in it.
function showField(id: string) {
  const box = document.getElementById(id);
  box?.scrollIntoView({ behavior: "smooth", block: "center" });
  box?.focus({ preventScroll: true });
}

export default function JoinForm() {
  const [status, setStatus] = useState<Status>({ state: "editing" });

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "").trim();

    // Typos in a password are easy to make and hard to spot.
    if (fields.get("password") !== fields.get("passwordAgain")) {
      setStatus({
        state: "error",
        message: "The two passwords don't match. Please type them again.",
      });
      showField("passwordAgain");
      return;
    }

    // An Instagram, a website, or both: never neither.
    if (text("instagram") === "" && text("website") === "") {
      setStatus({
        state: "error",
        message: "Please add your Instagram, your website, or both.",
      });
      showField("instagram");
      return;
    }

    setStatus({ state: "sending" });
    try {
      const response = await fetch("/api/join", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          company_fax: text("company_fax"), // the spam trap
          email: text("email"),
          password: String(fields.get("password") ?? ""),
          businessName: text("businessName"),
          address: text("address"),
          neighbourhood: text("neighbourhood"),
          website: text("website"),
          instagram: text("instagram"),
          summary: text("summary"),
          origin: text("origin"),
          purpose: text("purpose"),
          businessTags: fields.getAll("businessTag").map(String),
          certifications: text("certifications"),
          ownerName: text("ownerName"),
          contactPhone: text("contactPhone"),
          agreed: fields.get("agreed") === "on",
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
    } catch {
      setStatus({
        state: "error",
        message:
          "We couldn't reach GEMS. Check your internet connection and try again.",
      });
      return;
    }
    setStatus({ state: "done" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (status.state === "done") {
    return (
      <div
        role="status"
        className="mt-10 rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center"
      >
        <h2 className="text-2xl font-bold text-emerald-900">
          Thanks! Your application has been sent.
        </h2>
        <p className="mt-3 text-emerald-900">
          GEMS will review it and may contact you with questions. Once
          you&apos;re approved, your business page goes live and you can log in
          to add your gems (your products).
        </p>
        <Link
          href="/account"
          className="mt-6 inline-block rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
        >
          Check my application
        </Link>
      </div>
    );
  }

  const sending = status.state === "sending";
  return (
    <form onSubmit={handleSubmit} className="mt-10 space-y-10 text-left">
      {/* 1. The owner's login */}
      <fieldset className="space-y-5">
        <legend className="text-xl font-bold text-gray-900">
          Your GEMS login
        </legend>
        <p className="text-sm text-gray-600">
          You&apos;ll use these to check your application and, once you&apos;re
          approved, to add your gems.
        </p>
        <div>
          <label htmlFor="email" className={labelClass}>
            Email *
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            maxLength={200}
            autoComplete="email"
            className={inputClass}
          />
          <p className={hintClass}>
            GEMS will also use this to contact you about your application.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="password" className={labelClass}>
              Choose a password *
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={72}
              autoComplete="new-password"
              aria-describedby="password-hint"
              className={inputClass}
            />
            <p id="password-hint" className={hintClass}>
              At least {MIN_PASSWORD_LENGTH} characters.
            </p>
          </div>
          <div>
            <label htmlFor="passwordAgain" className={labelClass}>
              Type it again *
            </label>
            <input
              id="passwordAgain"
              name="passwordAgain"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={72}
              autoComplete="new-password"
              className={inputClass}
            />
          </div>
        </div>
      </fieldset>

      {/* 2. The business */}
      <fieldset className="space-y-5">
        <legend className="text-xl font-bold text-gray-900">
          Your business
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

      {/* 3. Their story */}
      <fieldset className="space-y-5">
        <legend className="text-xl font-bold text-gray-900">Your story</legend>
        <p className="text-sm text-gray-600">
          Tell us who you are and why you do what you do. This helps GEMS
          confirm your business and its filters (for example, that it&apos;s
          Black-owned), and it&apos;s shown on your business page once
          you&apos;re approved.
        </p>
        <div>
          <label htmlFor="summary" className={labelClass}>
            About you and your business *
          </label>
          <textarea
            id="summary"
            name="summary"
            required
            rows={4}
            maxLength={1000}
            aria-describedby="summary-hint"
            className={inputClass}
          />
          <p id="summary-hint" className={hintClass}>
            A short summary: who runs it, what you make or sell, and what makes
            it special.
          </p>
        </div>
        <div>
          <label htmlFor="origin" className={labelClass}>
            How it started *
          </label>
          <textarea
            id="origin"
            name="origin"
            required
            rows={3}
            maxLength={1000}
            aria-describedby="origin-hint"
            className={inputClass}
          />
          <p id="origin-hint" className={hintClass}>
            Your origin story: when, where and why you started.
          </p>
        </div>
        <div>
          <label htmlFor="purpose" className={labelClass}>
            Your purpose *
          </label>
          <textarea
            id="purpose"
            name="purpose"
            required
            rows={3}
            maxLength={1000}
            aria-describedby="purpose-hint"
            className={inputClass}
          />
          <p id="purpose-hint" className={hintClass}>
            What you hope to achieve, and who you&apos;re doing it for.
          </p>
        </div>
      </fieldset>

      {/* 4. Filters that describe the whole business */}
      <fieldset className="space-y-5">
        <legend className="text-xl font-bold text-gray-900">Your values</legend>
        <p className="text-sm text-gray-600">
          Shoppers can filter by these. Tick any that apply to your business.
          Once you&apos;re approved, you&apos;ll also tick filters for each
          product you add.
        </p>
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-semibold">Every business is vetted.</p>
          <p className="mt-1">
            Before your page goes live, GEMS checks that the filters you tick
            are correct. We may contact you for proof, such as a certificate.
            Applications with filters we can&apos;t confirm won&apos;t be
            approved until they&apos;re fixed.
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

      {/* 5. Contact details (private) */}
      <fieldset className="space-y-5">
        <legend className="text-xl font-bold text-gray-900">
          Your contact details
        </legend>
        <p className="text-sm text-gray-600">
          Only GEMS sees these (and your email), to contact you about your
          application. They&apos;re never shown on the site.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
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
          I own or manage this business, my answers and filters are accurate,
          and I understand GEMS will vet them and may contact me about this
          application. *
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
        {sending ? "Sending your application…" : "Send my application"}
      </button>
      <p className="text-sm text-gray-500">* means required.</p>
    </form>
  );
}
