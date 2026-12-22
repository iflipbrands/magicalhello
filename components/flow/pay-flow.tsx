"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckoutStage } from "@/components/flow/checkout-stage";
import { Button } from "@/components/ui/button";
import { PreviewNote } from "@/components/ui/preview-note";
import { getCheckoutSnapshot, getServerCheckoutSnapshot, subscribeCheckout } from "@/lib/checkout-draft";
import { productConfig } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { registerPreviewOrder } from "@/lib/operations/client";
import { createPreviewPass } from "@/lib/pass-store";

export function PayFlow() {
  const router = useRouter();
  const draft = useSyncExternalStore(subscribeCheckout, getCheckoutSnapshot, getServerCheckoutSnapshot);
  const [terms, setTerms] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [error, setError] = useState("");
  const price = formatMoney(productConfig.priceCents);
  const ready = Boolean(draft?.email && draft.santa);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft?.santa) return;
    if (!terms || !guardian) {
      setError("Both boxes need a check before payment.");
      return;
    }
    const pass = createPreviewPass({
      email: draft.email,
      parentName: draft.parentName,
      location: draft.location,
      santa: draft.santa,
      child: null,
    });
    void registerPreviewOrder(pass.email, pass.code);
    router.push("/activate");
  }

  if (!ready || !draft?.santa) {
    return (
      <CheckoutStage step={2}>
        <h1 className="text-4xl">Your details come first</h1>
        <p className="mt-3 leading-7 text-ink-soft">Payment opens after your basic details and Santa are filled in.</p>
        <Button href="/purchase" className="mt-6">
          Start at step 1
        </Button>
      </CheckoutStage>
    );
  }

  const santaLabel = draft.santa === "black" ? "Black Santa" : "Santa";

  return (
    <CheckoutStage step={2}>
      <h1 className="text-4xl text-balance">Secure payment</h1>
      <p className="mt-3 text-base leading-7 text-ink-soft">
        After this, you activate the device Santa will call. The date and time come after you activate.
      </p>
      <dl className="mt-6 divide-y divide-ink/10 rounded-2xl bg-paper px-4 ring-1 ring-gold/30">
        {[
          ["Name", draft.parentName],
          ["Email", draft.email],
          ["Zip code", draft.location],
          ["Santa", santaLabel],
        ].map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-3 text-sm">
            <dt className="font-semibold text-ink-soft">{label}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 py-3">
          <dt className="font-semibold">Total</dt>
          <dd className="text-3xl font-bold text-red">{price}</dd>
        </div>
      </dl>
      <form onSubmit={submit} className="mt-5 grid gap-4" noValidate>
        <PreviewNote>This preview does not charge a card. A real payment is confirmed before a code is created.</PreviewNote>
        <label className="flex items-start gap-3 text-sm leading-6">
          <input
            type="checkbox"
            checked={terms}
            onChange={(event) => {
              setTerms(event.target.checked);
              setError("");
            }}
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="font-semibold text-pine underline" onClick={(event) => event.stopPropagation()}>
              Terms
            </Link>{" "}
            and the{" "}
            <Link href="/privacy" className="font-semibold text-pine underline" onClick={(event) => event.stopPropagation()}>
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm leading-6">
          <input
            type="checkbox"
            checked={guardian}
            onChange={(event) => {
              setGuardian(event.target.checked);
              setError("");
            }}
          />
          <span>
            I am the parent or guardian. I understand Santa is powered by AI, I will stay with my child, and I will
            choose the date and time after I activate.
          </span>
        </label>
        {error ? <p className="text-sm font-semibold text-red">{error}</p> : null}
        <div className="grid grid-cols-2 gap-3">
          <Button href="/purchase" variant="secondary" size="large" className="w-full">
            Back
          </Button>
          <Button type="submit" size="large" className="w-full">
            Pay {price}
          </Button>
        </div>
        <p className="flex items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
          Securely paid through
          <StripeWordmark />
        </p>
      </form>
    </CheckoutStage>
  );
}

function StripeWordmark() {
  return (
    <svg viewBox="0 0 78 25" className="h-6 w-auto" role="img" aria-label="Stripe">
      <text x="0" y="19" fill="#635bff" fontFamily="Arial, Helvetica, sans-serif" fontSize="20" fontWeight="700">
        stripe
      </text>
    </svg>
  );
}
