import { productConfig } from "@/lib/config";
import type { ChildProfile, PreviewAppointment, SantaLook, StoredPass } from "@/lib/types";

const KEY = "magical-hello-pass-v1";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

let snapshot: StoredPass | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function parse(raw: string | null): StoredPass | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as StoredPass;
    if (!value || typeof value.preview !== "boolean" || typeof value.code !== "string") return null;
    return value;
  } catch {
    return null;
  }
}

function read() {
  if (loaded) return snapshot;
  loaded = true;
  if (typeof window === "undefined") return snapshot;
  snapshot = parse(localStorage.getItem(KEY));
  return snapshot;
}

function emit(next: StoredPass | null) {
  snapshot = next;
  loaded = true;
  if (typeof window !== "undefined") {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  }
  listeners.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== KEY) return;
    snapshot = parse(event.newValue);
    loaded = true;
    listeners.forEach((listener) => listener());
  });
}

export function subscribePass(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getPassSnapshot() {
  return read();
}

export function getServerPassSnapshot() {
  return null;
}

/**
 * Preview codes are created in the browser so the screens can be walked through.
 * Paid codes must be created on the server after Stripe verifies payment,
 * stored hashed, and validated only on the server.
 */
export function createPreviewCode() {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let body = "";
  for (const byte of bytes) body += ALPHABET[byte % ALPHABET.length];
  return `${productConfig.codePrefix}-${body}`;
}

export function createPreviewPass(input: {
  email: string;
  parentName: string;
  location: string;
  santa: SantaLook;
  child?: ChildProfile | null;
}) {
  const pass: StoredPass = {
    preview: true,
    code: createPreviewCode(),
    email: input.email.trim(),
    parentName: input.parentName.trim(),
    location: input.location.trim(),
    santa: input.santa,
    createdAt: new Date().toISOString(),
    deviceId: null,
    deviceLabel: null,
    activatedAt: null,
    child: input.child ?? null,
    consentAt: null,
    appointment: null,
    queueJoinedAt: null,
  };
  emit(pass);
  return pass;
}

export function savePaidPass(input: {
  code: string;
  email: string;
  parentName: string;
  location: string;
  santa: SantaLook;
}) {
  const pass: StoredPass = {
    preview: false,
    code: input.code,
    email: input.email.trim(),
    parentName: input.parentName.trim(),
    location: input.location.trim(),
    santa: input.santa,
    createdAt: new Date().toISOString(),
    deviceId: null,
    deviceLabel: null,
    activatedAt: null,
    child: null,
    consentAt: null,
    appointment: null,
    queueJoinedAt: null,
  };
  emit(pass);
  return pass;
}

export function restorePass(input: {
  code: string;
  santa: SantaLook;
  parentName: string;
  location: string;
  consentAt: string | null;
  appointmentStartUtc: string | null;
  appointmentEndUtc: string | null;
  appointmentTimezone: string | null;
}) {
  const pass: StoredPass = {
    preview: false,
    code: input.code,
    email: "",
    parentName: input.parentName,
    location: input.location,
    santa: input.santa,
    createdAt: new Date().toISOString(),
    deviceId: null,
    deviceLabel: null,
    activatedAt: null,
    child: null,
    consentAt: input.consentAt,
    appointment:
      input.appointmentStartUtc && input.appointmentEndUtc && input.appointmentTimezone
        ? {
            startUtc: input.appointmentStartUtc,
            endUtc: input.appointmentEndUtc,
            timezone: input.appointmentTimezone,
            token: crypto.randomUUID(),
          }
        : null,
    queueJoinedAt: null,
  };
  emit(pass);
  return pass;
}

export function discardPreviewPass() {
  emit(null);
}

export function activateOnDevice(deviceId: string, deviceLabel: string) {
  const pass = read();
  if (!pass) return "missing" as const;
  if (pass.deviceId && pass.deviceId !== deviceId) return "other-device" as const;
  emit({
    ...pass,
    deviceId,
    deviceLabel,
    activatedAt: pass.activatedAt ?? new Date().toISOString(),
  });
  return "ok" as const;
}

export function saveChild(child: ChildProfile) {
  const pass = read();
  if (!pass) return;
  const changed = JSON.stringify(pass.child) !== JSON.stringify(child);
  emit({
    ...pass,
    child,
    consentAt: changed ? null : pass.consentAt,
  });
}

export function saveConsent() {
  const pass = read();
  if (!pass) return;
  emit({ ...pass, consentAt: new Date().toISOString() });
}

export function saveAppointment(input: Omit<PreviewAppointment, "token">) {
  const pass = read();
  if (!pass) return null;
  const appointment: PreviewAppointment = {
    ...input,
    token: crypto.randomUUID(),
  };
  emit({ ...pass, appointment });
  return appointment;
}

export function joinQueue() {
  const pass = read();
  if (!pass || pass.queueJoinedAt) return;
  emit({ ...pass, queueJoinedAt: new Date().toISOString() });
}

export function leaveQueue() {
  const pass = read();
  if (!pass) return;
  emit({ ...pass, queueJoinedAt: null });
}
