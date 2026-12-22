import { productConfig } from "@/lib/config";
import type { SlotDay, TimeSlot } from "@/lib/types";

function startOfLocalDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function seasonEnd(year: number) {
  const { seasonEndMonth, seasonEndDay } = productConfig.scheduling;
  return new Date(year, seasonEndMonth - 1, seasonEndDay, 23, 59, 59, 999);
}

/**
 * Preview calendar in the customer's local time zone.
 * Saved times are UTC. This does not reserve capacity for anyone else.
 */
export function earliestVisit(purchasedAt: string, now = new Date()) {
  const hold = productConfig.scheduling.leadMinutes * 60 * 1000;
  return new Date(Math.max(now.getTime(), new Date(purchasedAt).getTime() + hold));
}

export function buildPreviewDays(now: Date, timeZone: string, earliest = now) {
  const { openHour, closeHour, slotMinutes, daysAhead } = productConfig.scheduling;
  const durationMs = productConfig.session.durationSeconds * 1000;
  const end = seasonEnd(now.getFullYear());
  const days: SlotDay[] = [];

  if (now > end) {
    return { days, closed: true as const };
  }

  for (let offset = 0; offset < daysAhead; offset += 1) {
    const day = startOfLocalDay(now);
    day.setDate(day.getDate() + offset);
    if (day > end) break;

    const slots: TimeSlot[] = [];
    for (let minutes = openHour * 60; minutes < closeHour * 60; minutes += slotMinutes) {
      const start = new Date(day);
      start.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
      if (start.getTime() < earliest.getTime()) continue;
      if (start.getTime() + durationMs > day.getTime() + closeHour * 60 * 60 * 1000) continue;

      const startUtc = start.toISOString();
      slots.push({
        id: startUtc,
        startUtc,
        endUtc: new Date(start.getTime() + durationMs).toISOString(),
        label: new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          minute: "2-digit",
          timeZone,
        }).format(start),
      });
    }

    if (slots.length === 0) continue;

    days.push({
      key: [
        day.getFullYear(),
        String(day.getMonth() + 1).padStart(2, "0"),
        String(day.getDate()).padStart(2, "0"),
      ].join("-"),
      weekday: new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone }).format(day),
      dayNumber: new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone }).format(day),
      monthLabel: new Intl.DateTimeFormat("en-US", { month: "short", timeZone }).format(day),
      slots,
    });
  }

  return { days, closed: days.length === 0 };
}
