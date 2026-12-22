/**
 * Product settings for Magical Hello.
 * Change these here. Do not scatter prices, durations, or capacity through the UI.
 * Provider secrets do not belong in this file or in any client component.
 */
export const productConfig = {
  name: "Magical Hello",
  tagline: "A Little Christmas Magic. A Very Special Hello.",
  description:
    "A personalized, live Santa conversation for your child. Santa listens, responds, and shares a few magical minutes this Christmas.",
  seasonYear: 2026,
  supportEmail: "help@magicalhello.com",
  currency: "usd",
  /** One Santa Pass. Checkout does not charge a card until Stripe is approved. */
  priceCents: 999,
  codePrefix: "HELLO",
  giftPrefix: "GIFT",
  session: {
    /** LemonSlice starter capacity. Raise this if the plan changes. */
    maxSimultaneous: 3,
    durationSeconds: 240,
    arrivalWindowMinutes: 5,
    /** Quiet time the live scheduler should keep between provider sessions. */
    bufferMinutes: 2,
    /**
     * If a live session drops, hold its slot this long before giving it away
     * or starting a replacement. Stops one disconnect from becoming two calls.
     */
    reconnectGraceSeconds: 45,
  },
  scheduling: {
    /** Local hours on the customer's clock. Appointments are stored in UTC. */
    openHour: 9,
    closeHour: 22,
    slotMinutes: 15,
    /** No visit can start until this many minutes after the Santa Pass is purchased. */
    leadMinutes: 5,
    daysAhead: 21,
    seasonEndMonth: 12,
    seasonEndDay: 26,
  },
} as const;

export const flowPaths = [
  "/purchase",
  "/child",
  "/pay",
  "/pass",
  "/install",
  "/activate",
  "/personalize",
  "/review",
  "/hello",
  "/waiting",
  "/schedule",
  "/reschedule",
] as const;
