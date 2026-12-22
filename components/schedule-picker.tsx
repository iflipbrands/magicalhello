"use client";

import { useState } from "react";
import { productConfig } from "@/lib/config";
import { formatClockHour, formatDuration, localTimeZone, timeZoneLabel } from "@/lib/format";
import { buildPreviewDays, earliestVisit } from "@/lib/schedule";
import type { TimeSlot } from "@/lib/types";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { PreviewNote } from "@/components/ui/preview-note";

function dayKeyFrom(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function SchedulePicker({
  mode,
  purchasedAt,
  onConfirm,
}: {
  mode: "book" | "reschedule";
  purchasedAt: string;
  onConfirm: (slot: TimeSlot, timeZone: string) => void;
}) {
  const [calendar] = useState(() => {
    const zone = localTimeZone();
    const now = new Date();
    const built = buildPreviewDays(now, zone, earliestVisit(purchasedAt));
    return {
      timeZone: zone,
      days: built.days,
      closed: built.closed,
      todayKey: dayKeyFrom(now),
      initialDay: built.days[0]?.key ?? null,
    };
  });
  const [dayKey, setDayKey] = useState<string | null>(calendar.initialDay);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const { timeZone, days, closed, todayKey } = calendar;
  const today = days.find((item) => item.key === todayKey) ?? null;
  const nextToday = today?.slots[0] ?? null;

  const day = days.find((item) => item.key === dayKey) ?? null;
  const slot = day?.slots.find((item) => item.id === slotId) ?? null;
  const arrival = productConfig.session.arrivalWindowMinutes;

  if (closed) {
    return (
      <p className="leading-7 text-ink-soft">
        This Christmas calendar is closed. Choose another season date when times open again.
      </p>
    );
  }

  return (
    <div className="grid gap-6">
      {nextToday ? (
        <div className="rounded-[1.6rem] border-2 border-dashed border-gold bg-gold-soft px-6 py-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red">Today</p>
          <p className="mt-3 font-display text-3xl text-balance">There are still times today.</p>
          <p className="mt-3 text-lg leading-8">
            The next opening is {nextToday.label}, if you want to grab it.
          </p>
          <p className="mx-auto mt-4 max-w-md text-base leading-7 text-ink-soft">
            If today does not work, choose another date and time below.
          </p>
        </div>
      ) : (
        <div className="rounded-[1.6rem] border border-ink/10 bg-paper px-6 py-14 text-center">
          <p className="font-display text-3xl text-balance">There are no times available today.</p>
          <p className="mx-auto mt-4 max-w-md text-lg leading-8 text-ink-soft">
            Choose a date and time that works for you.
          </p>
        </div>
      )}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {days.map((item) => {
          const selected = item.key === dayKey;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setDayKey(item.key);
                setSlotId(null);
                setAccepted(false);
              }}
              className={cn(
                "min-w-20 shrink-0 rounded-2xl px-3 py-3 text-center",
                selected
                  ? "bg-pine text-cream"
                  : item.key === todayKey
                    ? "bg-gold-soft text-ink ring-1 ring-gold"
                    : "bg-paper text-ink ring-1 ring-ink/10",
              )}
              aria-pressed={selected}
            >
              <span className="block text-xs font-semibold uppercase tracking-[0.14em]">
                {item.key === todayKey ? "Today" : item.weekday}
              </span>
              <span className="mt-1 block font-display text-2xl">{item.dayNumber}</span>
              <span className="block text-xs">{item.monthLabel}</span>
            </button>
          );
        })}
      </div>
      <p className="text-sm leading-6 text-ink-soft">
        Times are in {timeZoneLabel(timeZone)}. A visit cannot start until{" "}
        {productConfig.scheduling.leadMinutes} minutes after purchase. Santa is available from{" "}
        {formatClockHour(productConfig.scheduling.openHour)} to {formatClockHour(productConfig.scheduling.closeHour)}. Each
        conversation is {formatDuration(productConfig.session.durationSeconds)}.
      </p>
      {day ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {day.slots.map((item) => {
            const selected = item.id === slotId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSlotId(item.id);
                  setAccepted(false);
                }}
                className={cn(
                  "min-h-12 rounded-2xl px-3 py-2 text-sm font-semibold",
                  selected ? "bg-red text-cream" : "bg-paper text-ink ring-1 ring-ink/10",
                )}
                aria-pressed={selected}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}
      {slot ? (
        <div className="grid gap-4 rounded-[1.5rem] bg-paper p-5 ring-1 ring-gold/40">
          <div>
            <h2 className="text-2xl">{mode === "reschedule" ? "Move to this time" : "Your arrival window"}</h2>
            <p className="mt-2 leading-7 text-ink-soft">
              Open Magical Hello within {arrival} minutes of {slot.label}. If you do not join in that window, the time
              is released. Magical Hello cannot ring like a phone call if the app is completely closed, so plan to have
              it open.
            </p>
            {mode === "reschedule" ? (
              <p className="mt-2 leading-7 text-ink-soft">
                The current time stays in place until this new one is saved. After that, the original time is not
                guaranteed.
              </p>
            ) : null}
          </div>
          <label className="flex items-start gap-3 text-sm leading-6">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 accent-red"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
            />
            <span>
              I understand we need to open Magical Hello within {arrival} minutes, and that a closed app will not ring.
            </span>
          </label>
          <Button
            disabled={!accepted}
            onClick={() => onConfirm(slot, timeZone)}
          >
            {mode === "reschedule" ? "Move to this time" : "Save this time"}
          </Button>
        </div>
      ) : null}
      <PreviewNote>
        This preview saves a time on this device only. It does not hold a seat for other families, and it does not send
        a confirmation email yet.
      </PreviewNote>
    </div>
  );
}
