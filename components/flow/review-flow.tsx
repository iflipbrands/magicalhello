"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { FlowIntro } from "@/components/flow/flow-intro";
import { PassGate } from "@/components/pass-gate";
import { Button } from "@/components/ui/button";
import { getPassSnapshot, getServerPassSnapshot, saveConsent, subscribePass } from "@/lib/pass-store";

export function ReviewFlow() {
  return (
    <PassGate need="appointment">
      <ReviewBody />
    </PassGate>
  );
}

function callDevice(label: string | null) {
  if (!label) return "This device";
  const name = label.replace(/^this /i, "").trim();
  if (/^ipad$/i.test(name)) return "iPad";
  if (/^iphone$/i.test(name)) return "iPhone";
  if (/^android device$/i.test(name)) return "Android device";
  if (/^computer$/i.test(name)) return "Computer";
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function ReviewBody() {
  const router = useRouter();
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const [accepted, setAccepted] = useState(false);
  if (!pass) return null;

  const rows = [
    ...(pass.parentName ? [["Your name", pass.parentName]] : []),
    ...(pass.location ? [["Zip code", pass.location]] : []),
    ...(pass.santa ? [["Santa", pass.santa === "black" ? "Black Santa" : "Santa"]] : []),
    ["Device", callDevice(pass.deviceLabel)],
  ];

  return (
    <section className="wrap max-w-3xl py-10 lg:py-14">
      <FlowIntro
        backHref="/schedule"
        backLabel="Back to the time"
        eyebrow="Confirmation"
        title="Santa is ready to call"
        lede="Read the details and the disclaimer. A parent stays with the child for the visit."
      />
      <dl className="mt-6 divide-y divide-ink/10 rounded-[1.6rem] bg-paper px-5 ring-1 ring-gold/30">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:gap-4">
            <dt className="text-sm font-semibold uppercase tracking-[0.12em] text-pine">{label}</dt>
            <dd className="whitespace-pre-wrap leading-7">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm leading-6 text-ink-soft">
        When Santa pops up, please introduce yourself and your child. We do not gather information on your child, so
        please introduce your child.
      </p>
      {pass.consentAt ? (
        <div className="mt-6 grid gap-4">
          <p className="leading-7 text-ink-soft">You already agreed to supervise this visit.</p>
          <Button href="/hello" className="w-full sm:w-auto">
            See the booked call
          </Button>
        </div>
      ) : (
        <form
          className="mt-6 grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!accepted) return;
            saveConsent();
            router.push("/hello");
          }}
        >
          <label className="flex items-start gap-3 rounded-[1.4rem] bg-blush p-4 text-sm leading-6 ring-1 ring-red/10">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 accent-red"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
            />
            <span>
              I am the parent or guardian. I will start this visit and stay with my child. I understand Santa’s
              responses are created by AI, and that Santa will not ask my child for private details.
            </span>
          </label>
          <Button type="submit" disabled={!accepted} className="w-full sm:w-auto">
            Book the call
          </Button>
        </form>
      )}
    </section>
  );
}
