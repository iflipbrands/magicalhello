/**
 * Launch providers. Secrets stay on the server. Nothing here places a charge
 * or opens a Santa session.
 *
 * LemonSlice Hosted Pipeline is the live Santa provider: avatar, lip sync,
 * speech recognition, conversation, and voice. OpenAI and ElevenLabs are not
 * launch dependencies. Their seams stay empty so a later provider can be added
 * without rebuilding the app.
 */

export const providerNames = {
  payments: "stripe",
  santa: "lemonslice-hosted",
  email: "unconfigured",
  data: "supabase",
} as const;

export const futureProviders = {
  language: "unconfigured",
  voice: "unconfigured",
} as const;

/**
 * Future tables. Capacity, activation, and appointment conflicts are decided
 * in the database, not in the browser. There is no customer queue.
 * Admin resets write admin_audit_log and are never offered to customers.
 * A session is completed only after LemonSlice reports session_status COMPLETED.
 */
export type PlannedRecords = {
  orders: {
    id: string;
    stripeSessionId: string;
    customerEmail: string;
    purchaseStatus: "pending" | "paid" | "failed";
    amount: number;
    createdAt: string;
  };
  activationCodes: {
    id: string;
    orderId: string;
    codeHash: string;
    status: "unused" | "activated" | "completed" | "reset";
    activatedAt: string | null;
    deviceId: string | null;
    deviceMetadata: Record<string, string> | null;
    completedAt: string | null;
  };
  appointments: {
    id: string;
    activationCodeId: string;
    startUtc: string;
    endUtc: string;
    timezone: string;
    status: "held" | "released" | "attended" | "missed";
  };
  sessions: {
    id: string;
    activationCodeId: string;
    appointmentId: string;
    startedAt: string | null;
    endedAt: string | null;
    status: "starting" | "active" | "completed" | "failed" | "interrupted" | "timed_out";
    providerSessionId: string | null;
    failureReason: string | null;
    videoMinutes: number | null;
    hostedMinutes: number | null;
    providerCredits: number | null;
  };
};
