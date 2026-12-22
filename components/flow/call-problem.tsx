"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";

export function CallProblem() {
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/call/problem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, note }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(body.error || "The problem could not be saved.");
        return;
      }
      setSent(true);
    } catch {
      setError("The problem could not be saved. Try again.");
    } finally {
      setSaving(false);
    }
  }

  if (sent) {
    return (
      <section className="wrap max-w-xl py-16">
        <h1 className="font-display text-4xl text-balance">We have the problem</h1>
        <p className="mt-4 text-lg leading-8 text-ink-soft">
          Magical Hello will review it. If the call did not work, staff can give this Santa Pass another try.
        </p>
        <Button href="/waiting" className="mt-6">
          Back to the waiting room
        </Button>
      </section>
    );
  }

  return (
    <section className="wrap max-w-xl py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red">Call problem</p>
      <h1 className="mt-3 font-display text-4xl text-balance">Did something go wrong?</h1>
      <p className="mt-4 text-lg leading-8 text-ink-soft">
        Enter the secret code and tell us what happened. Please do not include a child&apos;s full name, address, or
        school.
      </p>
      <form onSubmit={(event) => void submit(event)} className="mt-8 grid gap-5">
        <Field label="Secret code">
          <TextInput
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            placeholder="HELLO-XXXXX"
            className="font-mono tracking-[0.12em]"
          />
        </Field>
        <Field label="What happened?" error={error}>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            rows={5}
            className="min-h-32 w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3 text-base text-ink outline-none focus:border-gold focus:ring-4 focus:ring-gold/25"
          />
        </Field>
        <Button type="submit" disabled={saving}>
          {saving ? "Sending…" : "Send the problem"}
        </Button>
      </form>
    </section>
  );
}
