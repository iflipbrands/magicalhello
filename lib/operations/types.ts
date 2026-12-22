export type LicenseStatus = "active" | "used" | "revoked" | "replaced";

export type License = {
  id: string;
  orderId: string;
  code: string;
  status: LicenseStatus;
  createdAt: string;
  replacesId: string | null;
  replacedById: string | null;
};

export type OrderRecord = {
  id: string;
  email: string;
  createdAt: string;
  preview: boolean;
  childFirstName: string | null;
  deviceLabel: string | null;
  activatedAt: string | null;
  licenseId: string;
  parentName?: string | null;
  location?: string | null;
  santa?: "classic" | "black" | null;
  checkoutSessionId?: string | null;
  emailedAt?: string | null;
  giftCode?: string | null;
  appointmentStartUtc?: string | null;
  appointmentEndUtc?: string | null;
  appointmentTimezone?: string | null;
  consentAt?: string | null;
};

export type CheckoutRecord = {
  id: string;
  email: string;
  parentName: string;
  location: string;
  santa: "classic" | "black";
  amountCents: number;
  currency: string;
  sessionId: string | null;
  status: "pending" | "paid" | "failed";
  orderId: string | null;
  createdAt: string;
  giftCode?: string | null;
};

export type GiftCardStatus = "unused" | "used" | "revoked";

export type GiftCardRecord = {
  id: string;
  code: string;
  status: GiftCardStatus;
  createdAt: string;
  usedAt: string | null;
  orderId: string | null;
  recipientEmail: string | null;
  recipientName: string | null;
  note: string | null;
  sentAt: string | null;
};

export type TranscriptLine = {
  at: string;
  speaker: "child" | "santa";
  text: string;
  via: "typed" | "spoken";
};

export type ConversationRecord = {
  id: string;
  sessionId: string;
  lines: TranscriptLine[];
};

export type VisitStatus = "open" | "ended_early" | "dropped" | "failed" | "timed_out" | "completed";

export type VisitRecord = {
  id: string;
  orderId: string;
  licenseId: string;
  conversationId: string;
  startedAt: string;
  endedAt: string | null;
  status: VisitStatus;
  outcomeNote: string;
  videoMinutes: number | null;
  hostedMinutes: number | null;
  providerSessionId: string | null;
  providerConfirmed: boolean;
};

export type AuditRecord = {
  id: string;
  at: string;
  action: "registered" | "revoked" | "reissued" | "used";
  orderId: string;
  licenseId: string;
  reason: string;
};

export type WaitingRecord = {
  code: string;
  joinedAt: string;
  lastSeenAt: string;
};

export type ProblemRecord = {
  id: string;
  code: string;
  orderId: string | null;
  note: string;
  createdAt: string;
};

export type TestimonialRecord = {
  id: string;
  code: string;
  orderId: string | null;
  visitId: string | null;
  stars: number;
  text: string;
  createdAt: string;
};

export type HomepageNoteRecord = {
  id: string;
  quote: string;
  name: string;
  by: string;
  testimonialId: string | null;
};

export type OperationsData = {
  orders: OrderRecord[];
  licenses: License[];
  visits: VisitRecord[];
  conversations: ConversationRecord[];
  audit: AuditRecord[];
  checkouts: CheckoutRecord[];
  waiting: WaitingRecord[];
  problems: ProblemRecord[];
  testimonials: TestimonialRecord[];
  homepageNotes: HomepageNoteRecord[];
  giftCards: GiftCardRecord[];
};
