"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { FlowIntro } from "@/components/flow/flow-intro";
import { JourneySteps } from "@/components/flow/journey-steps";
import { PassGate } from "@/components/pass-gate";
import { SchedulePicker } from "@/components/schedule-picker";
import { Button } from "@/components/ui/button";
import { formatAppointment } from "@/lib/format";
import { getPassSnapshot, getServerPassSnapshot, saveAppointment, subscribePass } from "@/lib/pass-store";
import type { TimeSlot } from "@/lib/types";

export function ScheduleFlow() {
  return (
    <PassGate need="activated">
      <ScheduleBody />
    </PassGate>
  );
}

function ScheduleBody() {
  const router = useRouter();
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  if (!pass) return null;

  function confirm(slot: TimeSlot, timeZone: string) {
    const appointment = saveAppointment({
      startUtc: slot.startUtc,
      endUtc: slot.endUtc,
      timezone: timeZone,
    });
    if (appointment) router.push("/review");
  }

  return (
    <section className="wrap max-w-3xl py-8 sm:py-14">
      <JourneySteps current={4} />
      <FlowIntro
        backHref="/activate"
        backLabel="Back"
        title="Choose a date and time"
        lede="This device is activated, so this is where Santa will call."
      />
      {pass.appointment ? (
        <div className="mt-6 rounded-[1.5rem] bg-paper p-5 ring-1 ring-gold/40">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Saved time</p>
          <p className="mt-2 text-lg">{formatAppointment(pass.appointment.startUtc, pass.appointment.timezone)}</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button href="/review">Review and book</Button>
            <Button href={`/reschedule?token=${pass.appointment.token}`} variant="secondary">
              Change the time
            </Button>
          </div>
        </div>
      ) : null}
      <div className="mt-12">
        <SchedulePicker mode="book" purchasedAt={pass.createdAt} onConfirm={confirm} />
      </div>
    </section>
  );
}
