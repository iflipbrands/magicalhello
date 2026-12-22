"use client";

import Image from "next/image";
import { useSyncExternalStore } from "react";
import { FlowIntro } from "@/components/flow/flow-intro";
import { PassGate } from "@/components/pass-gate";
import { Button } from "@/components/ui/button";
import { formatAppointment } from "@/lib/format";
import { getPassSnapshot, getServerPassSnapshot, subscribePass } from "@/lib/pass-store";

export function HelloFlow() {
  return (
    <PassGate need="consent">
      <BookedCall />
    </PassGate>
  );
}

function BookedCall() {
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const appointment = pass?.appointment;
  if (!appointment) return null;

  return (
    <section className="wrap max-w-3xl py-8 sm:py-14">
      <FlowIntro
        backHref="/review"
        backLabel="Review details"
        eyebrow="Booked"
        title="The call is booked"
        lede="Your visit with Santa is on the calendar. Open Magical Hello on this device when it is time."
      />
      <div className="mt-8 overflow-hidden rounded-[1.8rem] bg-pine text-cream shadow-[0_24px_60px_rgba(20,56,46,0.18)]">
        <Image
          src={pass?.santa === "black" ? "/images/santa-black-thumbs.jpg" : "/images/santa-thumbs.jpg"}
          alt={
            pass?.santa === "black"
              ? "Black Santa smiling and giving a thumbs up"
              : "Traditional Santa smiling and giving a thumbs up"
          }
          width={1600}
          height={900}
          priority
          className="h-auto w-full"
        />
        <div className="p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-gold-soft">Santa Claus</p>
          <p className="mt-2 font-display text-3xl sm:text-4xl">Calling from the North Pole</p>
          <p className="mt-4 text-lg">{formatAppointment(appointment.startUtc, appointment.timezone)}</p>
          <p className="mt-2 text-sm leading-6 text-cream/75">
            4 minute call. Arrive within 10 minutes. Parent must supervise.
          </p>
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button href={`/reschedule?token=${appointment.token}`} variant="secondary">
          Change the time
        </Button>
      </div>
    </section>
  );
}
