export type LicenseStatus = "active" | "revoked" | "replaced";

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
  preview: true;
  childFirstName: string | null;
  deviceLabel: string | null;
  activatedAt: string | null;
  licenseId: string;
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
  action: "registered" | "revoked" | "reissued";
  orderId: string;
  licenseId: string;
  reason: string;
};

export type OperationsData = {
  orders: OrderRecord[];
  licenses: License[];
  visits: VisitRecord[];
  conversations: ConversationRecord[];
  audit: AuditRecord[];
};
