"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FlowIntro } from "@/components/flow/flow-intro";
import { PassGate } from "@/components/pass-gate";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { cleanProfile, emptyChild, validateProfile } from "@/lib/profile";
import { syncOrderDetails } from "@/lib/operations/client";
import { getPassSnapshot, saveChild } from "@/lib/pass-store";
import type { ChildProfile } from "@/lib/types";

export function PersonalizeFlow() {
  return (
    <PassGate need="appointment">
      <PersonalizeForm />
    </PassGate>
  );
}

function PersonalizeForm() {
  const router = useRouter();
  const [form, setForm] = useState<ChildProfile>(() => getPassSnapshot()?.child ?? emptyChild);
  const [errors, setErrors] = useState<Partial<Record<keyof ChildProfile, string>>>({});

  function update<K extends keyof ChildProfile>(key: K, value: ChildProfile[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = cleanProfile(form);
    const found = validateProfile(next);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    saveChild(next);
    const pass = getPassSnapshot();
    if (pass) void syncOrderDetails({ code: pass.code, childFirstName: next.firstName });
    router.push("/review");
  }

  return (
    <section className="wrap max-w-3xl py-10 lg:py-14">
      <FlowIntro
        backHref="/review"
        backLabel="Back"
        eyebrow="Edit"
        title="Your child's name"
        lede="First name only. No last name, address, school, or phone number."
      />
      <form onSubmit={submit} className="mt-8 grid gap-5" noValidate>
        <Field label="Child's first name" error={errors.firstName}>
          <TextInput
            value={form.firstName}
            onChange={(event) => update("firstName", event.target.value)}
            autoComplete="off"
            maxLength={32}
            aria-invalid={Boolean(errors.firstName)}
          />
        </Field>
        <Button type="submit" className="w-full sm:w-auto">
          Review
        </Button>
      </form>
    </section>
  );
}
