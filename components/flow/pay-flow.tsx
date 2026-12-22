"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckoutStage } from "@/components/flow/checkout-stage";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { getCheckoutSnapshot, getServerCheckoutSnapshot, subscribeCheckout } from "@/lib/checkout-draft";
import { productConfig } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { savePaidPass } from "@/lib/pass-store";
import type { SantaLook } from "@/lib/types";

export function PayFlow() {
  const router = useRouter();
  const draft = useSyncExternalStore(subscribeCheckout, getCheckoutSnapshot, getServerCheckoutSnapshot);
  const [terms, setTerms] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const [giftCode, setGiftCode] = useState("");
  const [giftApplied, setGiftApplied] = useState(false);
  const [checkingGift, setCheckingGift] = useState(false);
  const price = formatMoney(giftApplied ? 0 : productConfig.priceCents);
  const ready = Boolean(draft?.email && draft.santa);

  async function applyGift() {
    setCheckingGift(true);
    setError("");
    try {
      const response = await fetch("/api/checkout/gift/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ giftCode }),
      });
      const body = (await response.json()) as { valid?: boolean; code?: string; error?: string };
      if (!response.ok || !body.valid || !body.code) {
        setGiftApplied(false);
        setError(body.error || "That gift card could not be used.");
        setCheckingGift(false);
        return;
      }
      setGiftCode(body.code);
      setGiftApplied(true);
    } catch {
      setGiftApplied(false);
      setError("That gift card could not be checked. Please try again.");
    }
    setCheckingGift(false);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft?.santa) return;
    if (!terms || !guardian) {
      setError("Both boxes need a check before payment.");
      return;
    }
    setPaying(true);
    setError("");
    try {
      if (giftApplied) {
        const response = await fetch("/api/checkout/gift", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: draft.email,
            parentName: draft.parentName,
            location: draft.location,
            santa: draft.santa,
            giftCode,
          }),
        });
        const body = (await response.json()) as {
          error?: string;
          pass?: { code: string; email: string; parentName: string; location: string; santa: SantaLook };
        };
        if (!response.ok || !body.pass) {
          setError(body.error || "The gift card could not open the waiting room.");
          setPaying(false);
          return;
        }
        savePaidPass(body.pass);
        router.push("/waiting");
        return;
      }

      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: draft.email,
          parentName: draft.parentName,
          location: draft.location,
          santa: draft.santa,
        }),
      });
      const body = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !body.url) {
        setError(body.error || "Payment could not open. Please try again.");
        setPaying(false);
        return;
      }
      window.location.assign(body.url);
    } catch {
      setError("Payment could not open. Please try again.");
      setPaying(false);
    }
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
        After payment, your secret code opens the waiting room. Stay on that page so Santa can call.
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
        <Field label="Gift card code" hint="A gift card covers the whole call. The total goes to zero.">
          <div className="flex flex-col gap-2 sm:flex-row">
            <TextInput
              value={giftCode}
              onChange={(event) => {
                setGiftCode(event.target.value.toUpperCase());
                setGiftApplied(false);
                setError("");
              }}
              placeholder="GIFT-XXXXX"
              autoComplete="off"
              spellCheck={false}
            />
            <Button type="button" variant="secondary" className="sm:w-auto" disabled={checkingGift || !giftCode.trim()} onClick={() => void applyGift()}>
              {checkingGift ? "Checking" : giftApplied ? "Applied" : "Apply"}
            </Button>
          </div>
        </Field>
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
            I am the parent or guardian. I understand Santa is powered by AI, and I will stay with my child.
          </span>
        </label>
        {error ? <p className="text-sm font-semibold text-red">{error}</p> : null}
        <div className="grid grid-cols-2 gap-3">
          <Button href="/purchase" variant="secondary" size="large" className="w-full">
            Back
          </Button>
          <Button type="submit" size="large" className="w-full" disabled={paying}>
            {paying ? (giftApplied ? "Opening waiting room" : "Opening payment") : giftApplied ? "Use gift card" : `Pay ${price}`}
          </Button>
        </div>
        {giftApplied ? (
          <p className="text-center text-sm font-semibold text-pine">This gift card covers the Santa call.</p>
        ) : (
          <p className="flex items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
            Securely paid through
            <StripeWordmark />
          </p>
        )}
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
