"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

export function CallFeedback({
  code,
  visitId,
  onDone,
}: {
  code: string;
  visitId: string | null;
  onDone: () => void;
}) {
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (stars < 1) {
      setError("Choose how many stars this call earned.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/call/testimonial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, stars, text, visitId }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(body.error || "The rating could not be saved.");
        return;
      }
      onDone();
    } catch {
      setError("The rating could not be saved. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-pine-deep/80 px-4" role="presentation">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="call-feedback-title"
        onSubmit={(event) => void submit(event)}
        className="w-full max-w-sm rounded-[1.6rem] bg-cream px-5 py-6 text-left text-ink shadow-[0_24px_60px_rgba(8,14,22,0.35)]"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red">After the call</p>
        <h2 id="call-feedback-title" className="mt-2 text-3xl">
          How was your call with Santa?
        </h2>
        <div className="mt-5 flex justify-center gap-2" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((value) => {
            const selected = value <= stars;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={stars === value}
                aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                onClick={() => setStars(value)}
                className={`grid h-12 w-12 place-items-center rounded-full text-2xl ${
                  selected ? "bg-gold text-cream" : "bg-paper text-gold ring-1 ring-ink/10"
                }`}
              >
                ★
              </button>
            );
          })}
        </div>
        <label className="mt-5 block">
          <span className="mb-2 block text-sm font-semibold">Leave a short note, if you like</span>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={280}
            rows={3}
            placeholder="What should other families know?"
            className="min-h-24 w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3 text-base text-ink outline-none focus:border-gold focus:ring-4 focus:ring-gold/25"
          />
        </label>
        <p className="mt-2 text-sm leading-6 text-ink-soft">Please do not include a child&apos;s full name, address, or school.</p>
        {error ? <p className="mt-2 text-sm font-semibold text-red">{error}</p> : null}
        <Button type="submit" className="mt-5 w-full" disabled={saving}>
          {saving ? "Sending…" : "Send"}
        </Button>
        <button type="button" className="mt-3 w-full text-sm font-semibold text-pine" onClick={onDone}>
          Skip
        </button>
      </form>
    </div>
  );
}
