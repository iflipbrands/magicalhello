export type ChildProfile = {
  firstName: string;
  age: number;
  interests: string;
  favoriteThings: string;
  christmasWishes: string;
  optionalMessage: string;
};

export type PreviewAppointment = {
  startUtc: string;
  endUtc: string;
  timezone: string;
  /** Matches the reschedule link. Not a server credential. */
  token: string;
};

/**
 * Browser-only preview of a Santa Pass.
 * A paid pass will be created on the server after Stripe confirms payment.
 */
export type SantaLook = "classic" | "black";

export type StoredPass = {
  preview: true;
  code: string;
  email: string;
  parentName?: string;
  location?: string;
  santa?: SantaLook;
  createdAt: string;
  deviceId: string | null;
  deviceLabel: string | null;
  activatedAt: string | null;
  child: ChildProfile | null;
  consentAt: string | null;
  appointment: PreviewAppointment | null;
  queueJoinedAt: string | null;
};

export type TimeSlot = {
  id: string;
  startUtc: string;
  endUtc: string;
  label: string;
};

export type SlotDay = {
  key: string;
  weekday: string;
  dayNumber: string;
  monthLabel: string;
  slots: TimeSlot[];
};
