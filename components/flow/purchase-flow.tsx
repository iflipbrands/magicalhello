"use client";

import Image from "next/image";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckoutStage } from "@/components/flow/checkout-stage";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { getCheckoutSnapshot, getServerCheckoutSnapshot, saveCheckoutDraft, subscribeCheckout } from "@/lib/checkout-draft";
import type { SantaLook } from "@/lib/types";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const namePattern = /^[\p{L}][\p{L}\s.'’-]*$/u;
const postalPattern = /^(?=.*\d)[A-Za-z0-9][A-Za-z0-9 -]{1,10}[A-Za-z0-9]$/;

const looks: { id: SantaLook; label: string; src: string; scale: number; x: number; y: number }[] = [
  { id: "classic", label: "Traditional Santa", src: "/images/santa.jpg", scale: 1, x: 0.5, y: 0.18 },
  { id: "black", label: "Black Santa", src: "/images/santa-black-v7.jpg", scale: 1.38, x: 0.68, y: 0.14 },
];

const portraitRatio = 1152 / 864;

export function PurchaseFlow() {
  const router = useRouter();
  const draft = useSyncExternalStore(subscribeCheckout, getCheckoutSnapshot, getServerCheckoutSnapshot);
  const [parentName, setParentName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [location, setLocation] = useState<string | null>(null);
  const [picked, setPicked] = useState<SantaLook | null>(null);
  const [error, setError] = useState("");
  const nameValue = parentName ?? draft?.parentName ?? "";
  const emailValue = email ?? draft?.email ?? "";
  const locationValue = location ?? draft?.location ?? "";
  const santa = picked ?? draft?.santa ?? "classic";

  function submit(event: FormEvent) {
    event.preventDefault();
    const name = nameValue.trim();
    const nextEmail = emailValue.trim();
    const postal = locationValue.trim().toUpperCase();
    if (name.length < 2 || name.length > 60 || !namePattern.test(name)) {
      setError("Add the parent's name.");
      return;
    }
    if (!emailPattern.test(nextEmail)) {
      setError("Add the email for the receipt and the visit.");
      return;
    }
    if (!postalPattern.test(postal)) {
      setError("Add a zip code or postal code.");
      return;
    }
    saveCheckoutDraft({ parentName: name, email: nextEmail, location: postal, santa, child: null });
    router.push("/pay");
  }

  return (
    <CheckoutStage wide step={1}>
      <h1 className="text-4xl text-balance">Basic details</h1>
      <p className="mt-3 text-base leading-7 text-ink-soft">
        Please enter the parent&apos;s name, email, and zip code (postal code). We will never share your details.
      </p>
      <form onSubmit={submit} className="mt-6 grid gap-5" noValidate>
        <Field label="Parent's name (contact)">
          <TextInput
            value={nameValue}
            onChange={(event) => {
              setParentName(event.target.value);
              setError("");
            }}
            autoComplete="name"
            maxLength={60}
          />
        </Field>
        <Field label="Email">
          <TextInput
            type="email"
            autoComplete="email"
            inputMode="email"
            value={emailValue}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
            }}
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Zip code (postal code)">
          <TextInput
            value={locationValue}
            onChange={(event) => {
              setLocation(event.target.value);
              setError("");
            }}
            autoComplete="postal-code"
            placeholder="98101"
            maxLength={12}
            spellCheck={false}
          />
        </Field>
        <fieldset>
          <legend className="text-lg font-semibold">Choose which Santa:</legend>
          <div className="mt-4 flex items-start justify-center gap-5 sm:gap-12">
            {looks.map((look) => {
              const selected = santa === look.id;
              return (
                <button
                  key={look.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPicked(look.id)}
                  className="flex w-[8.75rem] flex-col items-center gap-2 sm:w-44"
                >
                  <span
                    className={`relative block h-[8.5rem] w-[8.5rem] overflow-hidden rounded-full ring-2 sm:h-44 sm:w-44 ${selected ? "ring-red ring-offset-2 ring-offset-cream" : "ring-ink/15"}`}
                  >
                    <Image
                      src={look.src}
                      alt=""
                      width={864}
                      height={1152}
                      sizes="176px"
                      className="absolute max-w-none"
                      style={{
                        width: `${look.scale * 100}%`,
                        height: `${look.scale * portraitRatio * 100}%`,
                        left: `${-(look.scale - 1) * look.x * 100}%`,
                        top: `${-(portraitRatio * look.scale - 1) * look.y * 100}%`,
                      }}
                    />
                  </span>
                  <span className={`text-center text-sm font-semibold ${selected ? "text-red" : "text-ink"}`}>{look.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <p className="flex items-start gap-3 rounded-2xl bg-paper px-4 py-3 text-sm leading-6 text-ink ring-1 ring-gold/40">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-red text-cream" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5" strokeLinecap="round" />
              <path d="M12 16.5h.01" strokeLinecap="round" />
            </svg>
          </span>
          <span>
            When Santa pops up, please introduce yourself and your child. We do not gather information on your child, so
            please introduce your child.
          </span>
        </p>
        {error ? <p className="text-sm font-semibold text-red">{error}</p> : null}
        <Button type="submit" className="w-full">
          Continue to payment
        </Button>
      </form>
    </CheckoutStage>
  );
}
