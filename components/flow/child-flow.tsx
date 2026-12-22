"use client";

import Image from "next/image";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckoutStage } from "@/components/flow/checkout-stage";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { getCheckoutSnapshot, getServerCheckoutSnapshot, saveCheckoutDraft, subscribeCheckout } from "@/lib/checkout-draft";
import { cleanProfile, emptyChild, validateProfile } from "@/lib/profile";
import type { ChildProfile, SantaLook } from "@/lib/types";

const looks: { id: SantaLook; label: string; src: string; scale: number; x: number; y: number }[] = [
  { id: "classic", label: "Traditional Santa", src: "/images/santa.jpg", scale: 1, x: 0.5, y: 0.18 },
  { id: "black", label: "Black Santa", src: "/images/santa-black-v7.jpg", scale: 1.38, x: 0.68, y: 0.14 },
];

const portraitRatio = 1152 / 864;

export function ChildFlow() {
  const router = useRouter();
  const draft = useSyncExternalStore(subscribeCheckout, getCheckoutSnapshot, getServerCheckoutSnapshot);
  const [picked, setPicked] = useState<SantaLook | null>(null);
  const [form, setForm] = useState<ChildProfile | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof ChildProfile, string>>>({});
  const santa = picked ?? draft?.santa ?? "classic";
  const values = form ?? draft?.child ?? emptyChild;

  if (draft && !draft.email) {
    return (
      <CheckoutStage step={2}>
        <h1 className="text-4xl">Start with contact information</h1>
        <Button href="/purchase" className="mt-6">
          Back to step 1
        </Button>
      </CheckoutStage>
    );
  }

  function update<K extends keyof ChildProfile>(key: K, value: ChildProfile[K]) {
    setForm((current) => ({ ...(current ?? draft?.child ?? emptyChild), [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = cleanProfile(values);
    const found = validateProfile(next);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (!draft?.email) {
      router.push("/purchase");
      return;
    }
    saveCheckoutDraft({ santa, child: next });
    router.push("/pay");
  }

  return (
    <CheckoutStage wide step={2}>
      <h1 className="text-4xl text-balance">Call details</h1>
      <p className="mt-3 text-base leading-7 text-ink-soft">
        Choose the Santa you would like for your call, and add your child&apos;s first name.
      </p>
      <form onSubmit={submit} className="mt-6 grid gap-4" noValidate>
        <fieldset>
          <legend className="text-lg font-semibold">Which Santa?</legend>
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
        <h2 className="mt-3 text-2xl">Child&apos;s information</h2>
        <Field label="Child's first name" error={errors.firstName}>
          <TextInput
            value={values.firstName}
            onChange={(event) => update("firstName", event.target.value)}
            autoComplete="off"
            maxLength={32}
            aria-invalid={Boolean(errors.firstName)}
          />
        </Field>
        <p className="text-sm leading-6 text-ink-soft">No last name, school, or phone number.</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" className="w-full sm:w-auto">
            Continue to payment
          </Button>
          <Button href="/purchase" variant="secondary" className="w-full sm:w-auto">
            Back
          </Button>
        </div>
      </form>
    </CheckoutStage>
  );
}
