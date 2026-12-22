"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getDeviceSnapshot, getServerDeviceSnapshot, subscribeDevice } from "@/lib/device";
import {
  getPassSnapshot,
  getServerPassSnapshot,
  subscribePass,
} from "@/lib/pass-store";

type Need = "pass" | "activated" | "appointment" | "consent";

export function PassGate({ need, children }: { need: Need; children: ReactNode }) {
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const deviceSnapshot = useSyncExternalStore(subscribeDevice, getDeviceSnapshot, getServerDeviceSnapshot);
  const [deviceId, deviceLabel] = deviceSnapshot.split("|");

  if (!deviceSnapshot || !deviceId) {
    return <p className="px-5 py-20 text-center text-ink-soft">Opening your Santa Pass…</p>;
  }

  if (!pass) {
    return (
      <SendTo
        href="/purchase"
        title="Start with a Santa Pass"
        body="The next screens open after you create a preview pass. No card is charged."
      />
    );
  }

  if (pass.deviceId && pass.deviceId !== deviceId) {
    return (
      <section className="wrap max-w-xl py-16">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-red">One device</p>
        <h1 className="mt-3 font-display text-4xl text-balance">This Santa Pass is already activated.</h1>
        <p className="mt-4 text-lg leading-8 text-ink-soft">
          It is tied to {pass.deviceLabel ?? deviceLabel ?? "another device"}. Customers cannot move a pass. Open Magical Hello
          on the device where it was activated.
        </p>
      </section>
    );
  }

  if (need !== "pass" && !pass.activatedAt) {
    return (
      <SendTo
        href="/activate"
        title="Activate this device first"
        body="The Santa Pass has to be activated on the device your child will use."
      />
    );
  }

  if (need !== "pass" && need !== "activated" && !pass.appointment) {
    return (
      <SendTo
        href="/schedule"
        title="Choose a time first"
        body="Pick an open visit before the call. A time cannot start within 5 minutes of purchase."
      />
    );
  }

  if (need === "consent" && !pass.consentAt) {
    return (
      <SendTo
        href="/review"
        title="Review the details"
        body="A parent confirms the details and agrees to supervise before the visit."
      />
    );
  }

  return children;
}

function SendTo({ href, title, body }: { href: string; title: string; body: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(href);
  }, [href, router]);

  return (
    <section className="wrap max-w-xl py-16">
      <h1 className="font-display text-4xl text-balance">{title}</h1>
      <p className="mt-4 text-lg leading-8 text-ink-soft">{body}</p>
      <Button href={href} className="mt-6">
        Continue
      </Button>
    </section>
  );
}
