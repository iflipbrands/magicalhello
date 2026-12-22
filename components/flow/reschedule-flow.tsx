"use client";

import { useState, useSyncExternalStore } from "react";
import { FlowIntro } from "@/components/flow/flow-intro";
import { PassGate } from "@/components/pass-gate";
import { SchedulePicker } from "@/components/schedule-picker";
import { Button } from "@/components/ui/button";
import { PreviewNote } from "@/components/ui/preview-note";
import { formatAppointment } from "@/lib/format";
import { getPassSnapshot, getServerPassSnapshot, saveAppointment, subscribePass } from "@/lib/pass-store";
import type { PreviewAppointment, TimeSlot } from "@/lib/types";

function subscribeToken() {
  return () => {};
}

function readToken() {
  return new URLSearchParams(window.location.search).get("token") ?? "";
}

export function RescheduleFlow() {
  return (
    <PassGate need="activated">
      <RescheduleBody />
    </PassGate>
  );
}

function RescheduleBody() {
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const token = useSyncExternalStore(subscribeToken, readToken, () => null);
  const [saved, setSaved] = useState<PreviewAppointment | null>(null);

  if (token === null || !pass) {
    return <p className="px-5 py-20 text-center text-ink-soft">Opening your time…</p>;
  }

  const appointment = pass.appointment;
  const allowed = Boolean(appointment && token && appointment.token === token);

  function confirm(slot: TimeSlot, timeZone: string) {
    const next = saveAppointment({
      startUtc: slot.startUtc,
      endUtc: slot.endUtc,
      timezone: timeZone,
    });
    if (!next || !pass) return;
    void fetch("/api/call/appointment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: pass.code,
        startUtc: next.startUtc,
        endUtc: next.endUtc,
        timezone: next.timezone,
      }),
    });
    setSaved(next);
  }

  if (saved) {
    return (
      <section className="wrap max-w-3xl py-10 lg:py-14">
        <FlowIntro
          backHref="/hello"
          backLabel="Back"
          eyebrow="Time moved"
          title="Your new preview time is saved"
          lede={formatAppointment(saved.startUtc, saved.timezone)}
        />
        <p className="mt-6 leading-7 text-ink-soft">
          The previous time was released only after this one was saved. The original time is no longer held, even as a
          preview on this device.
        </p>
        <Button href="/hello" className="mt-6">
          Done
        </Button>
      </section>
    );
  }

  return (
    <section className="wrap max-w-3xl py-10 lg:py-14">
      <FlowIntro
        backHref="/hello"
        backLabel="Back"
        eyebrow="Reschedule"
        title="Choose another time"
        lede="This page is what a private link in the confirmation email will open. The link has to match the saved visit."
      />
      <div className="mt-6">
        <PreviewNote>
          The preview link works only in this browser. It is not a secure server link yet, and it does not hold a seat
          on a shared calendar.
        </PreviewNote>
      </div>
      {!appointment ? (
        <div className="mt-6">
          <p className="leading-7 text-ink-soft">There is no time to move yet.</p>
          <Button href="/schedule" className="mt-4">
            Schedule a call
          </Button>
        </div>
      ) : null}
      {appointment && !allowed ? (
        <p className="mt-6 leading-7 text-ink-soft">
          This link does not match the preview saved on this browser. Open reschedule from your Santa Pass instead of
          guessing the address.
        </p>
      ) : null}
      {appointment && allowed ? (
        <div className="mt-8 grid gap-6">
          <p className="leading-7">
            Current time: <span className="font-semibold">{formatAppointment(appointment.startUtc, appointment.timezone)}</span>
          </p>
          <SchedulePicker mode="reschedule" purchasedAt={pass.createdAt} onConfirm={confirm} />
        </div>
      ) : null}
    </section>
  );
}
