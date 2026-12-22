import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { productConfig } from "@/lib/config";
import { estimateWaitSeconds } from "@/lib/queue";
import type {
  AuditRecord,
  CheckoutRecord,
  ConversationRecord,
  License,
  OperationsData,
  ProblemRecord,
  OrderRecord,
  TestimonialRecord,
  HomepageNoteRecord,
  GiftCardRecord,
  TranscriptLine,
  VisitRecord,
  VisitStatus,
} from "@/lib/operations/types";
import { defaultHomepageNotes } from "@/lib/homepage-notes";
import type { SantaLook } from "@/lib/types";

const filePath = path.join(process.cwd(), "data", "operations.json");
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const empty: OperationsData = {
  orders: [],
  licenses: [],
  visits: [],
  conversations: [],
  audit: [],
  checkouts: [],
  waiting: [],
  problems: [],
  testimonials: [],
  homepageNotes: [],
  giftCards: [],
};

let chain: Promise<unknown> = Promise.resolve();

function change<T>(work: (data: OperationsData) => T) {
  const run = chain.then(async () => {
    const data = await readData();
    const result = work(data);
    await writeData(data);
    return result;
  });
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function readData(): Promise<OperationsData> {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as OperationsData;
    return {
      orders: parsed.orders ?? [],
      licenses: parsed.licenses ?? [],
      visits: parsed.visits ?? [],
      conversations: parsed.conversations ?? [],
      audit: parsed.audit ?? [],
      checkouts: parsed.checkouts ?? [],
      waiting: parsed.waiting ?? [],
      problems: parsed.problems ?? [],
      testimonials: parsed.testimonials ?? [],
      homepageNotes: Array.isArray(parsed.homepageNotes)
        ? parsed.homepageNotes
        : defaultHomepageNotes.map((note) => ({ ...note })),
      giftCards: parsed.giftCards ?? [],
    };
  } catch {
    return structuredClone(empty);
  }
}

async function writeData(data: OperationsData) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(data, null, 2));
}

function code() {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let body = "";
  for (const byte of bytes) body += alphabet[byte % alphabet.length];
  return `${productConfig.codePrefix}-${body}`;
}

function audit(data: OperationsData, entry: Omit<AuditRecord, "id" | "at">) {
  data.audit.unshift({ ...entry, id: randomUUID(), at: new Date().toISOString() });
}

export function listOperations() {
  return change((data) => {
    expireStaleVisits(data);
    pruneWaiting(data);
    return structuredClone(data);
  });
}

export async function homepageTestimonials() {
  const data = await readData();
  return data.homepageNotes;
}

export function licenseStatus(codeValue: string) {
  return change((data) => data.licenses.find((item) => item.code === codeValue)?.status ?? "unknown");
}

const waitingHoldMs = 25_000;

function visitLimitMs() {
  return (productConfig.session.durationSeconds + productConfig.session.reconnectGraceSeconds) * 1000;
}

function expireStaleVisits(data: OperationsData) {
  const now = Date.now();
  for (const visit of data.visits) {
    if (visit.status !== "open") continue;
    if (now - new Date(visit.startedAt).getTime() <= visitLimitMs()) continue;
    visit.status = "timed_out";
    visit.endedAt = new Date(now).toISOString();
    visit.outcomeNote = "The room was released after the four-minute visit.";
  }
}

function pruneWaiting(data: OperationsData) {
  const cutoff = Date.now() - waitingHoldMs;
  data.waiting = data.waiting.filter((item) => new Date(item.lastSeenAt).getTime() >= cutoff);
}

function openVisits(data: OperationsData) {
  return data.visits.filter((visit) => visit.status === "open");
}

function remainingSeconds(startedAt: string) {
  const elapsed = (Date.now() - new Date(startedAt).getTime()) / 1000;
  return Math.max(0, Math.ceil(productConfig.session.durationSeconds - elapsed));
}

function lineStatus(data: OperationsData, codeValue: string) {
  expireStaleVisits(data);
  pruneWaiting(data);
  const active = openVisits(data);
  const index = data.waiting.findIndex((item) => item.code === codeValue);
  const peopleAhead = index < 0 ? data.waiting.length : index;
  const waitSeconds = estimateWaitSeconds({
    activeRemainingSeconds: active.map((visit) => remainingSeconds(visit.startedAt)),
    peopleAhead,
    durationSeconds: productConfig.session.durationSeconds,
    maxSimultaneous: productConfig.session.maxSimultaneous,
  });
  const roomsOpen = Math.max(0, productConfig.session.maxSimultaneous - active.length);
  return {
    roomsBusy: active.length,
    roomsOpen,
    peopleAhead: index < 0 ? 0 : index,
    inLine: index >= 0,
    waitSeconds,
    waitMinutes: waitSeconds <= 0 ? 0 : Math.max(1, Math.ceil(waitSeconds / 60)),
    yourTurn: index >= 0 && waitSeconds <= 0 && roomsOpen > 0,
  };
}

export function joinWaiting(codeValue: string) {
  return change((data) => {
    const license = data.licenses.find((item) => item.code === codeValue);
    const order = license ? orderFor(data, license) : undefined;
    if (!license || !order) return { error: "That code was not found." } as const;
    if (license.status === "used") return { error: "This code has already been used." } as const;
    if (license.status !== "active") return { error: "That code was not found." } as const;
    expireStaleVisits(data);
    pruneWaiting(data);
    const now = new Date().toISOString();
    const existing = data.waiting.find((item) => item.code === codeValue);
    if (existing) existing.lastSeenAt = now;
    else data.waiting.push({ code: codeValue, joinedAt: now, lastSeenAt: now });
    return lineStatus(data, codeValue);
  });
}

export function leaveWaiting(codeValue: string) {
  return change((data) => {
    data.waiting = data.waiting.filter((item) => item.code !== codeValue);
    return { ok: true } as const;
  });
}

export function readWaiting(codeValue: string) {
  return change((data) => {
    const license = data.licenses.find((item) => item.code === codeValue);
    if (!license) return { error: "That code was not found." } as const;
    if (license.status === "used") return { error: "This code has already been used." } as const;
    if (license.status !== "active") return { error: "That code was not found." } as const;
    const current = data.waiting.find((item) => item.code === codeValue);
    if (current) current.lastSeenAt = new Date().toISOString();
    return lineStatus(data, codeValue);
  });
}

export function lookupCall(codeValue: string) {
  return change((data) => {
    const license = data.licenses.find((item) => item.code === codeValue);
    const order = license ? orderFor(data, license) : undefined;
    if (!license || !order) return { error: "That code was not found." } as const;
    if (license.status === "used") return { error: "This code has already been used." } as const;
    if (license.status !== "active") return { error: "This Santa Pass has been turned off." } as const;
    const line = lineStatus(data, codeValue);
    return {
      santa: order.santa === "black" ? "black" : "classic",
      parentName: order.parentName ?? "",
      location: order.location ?? "",
      appointmentStartUtc: order.appointmentStartUtc ?? null,
      appointmentEndUtc: order.appointmentEndUtc ?? null,
      appointmentTimezone: order.appointmentTimezone ?? null,
      consentAt: order.consentAt ?? null,
      canTalkNow: line.yourTurn,
      waitMinutes: line.waitMinutes,
    } as const;
  });
}

export function saveCallAppointment(input: {
  code: string;
  startUtc: string;
  endUtc: string;
  timezone: string;
}) {
  return change((data) => {
    const license = data.licenses.find((item) => item.code === input.code);
    const order = license ? orderFor(data, license) : undefined;
    if (!license || !order || license.status !== "active") return null;
    order.appointmentStartUtc = input.startUtc;
    order.appointmentEndUtc = input.endUtc;
    order.appointmentTimezone = input.timezone.slice(0, 80);
    data.waiting = data.waiting.filter((item) => item.code !== input.code);
    return order;
  });
}

export function saveCallConsent(codeValue: string) {
  return change((data) => {
    const license = data.licenses.find((item) => item.code === codeValue);
    const order = license ? orderFor(data, license) : undefined;
    if (!license || !order || license.status !== "active") return null;
    order.consentAt = order.consentAt ?? new Date().toISOString();
    return order;
  });
}

export function createPendingCheckout(input: {
  email: string;
  parentName: string;
  location: string;
  santa: SantaLook;
}) {
  return change((data) => {
    const checkout: CheckoutRecord = {
      id: randomUUID(),
      email: input.email,
      parentName: input.parentName,
      location: input.location,
      santa: input.santa,
      amountCents: productConfig.priceCents,
      currency: productConfig.currency,
      sessionId: null,
      status: "pending",
      orderId: null,
      createdAt: new Date().toISOString(),
    };
    data.checkouts.push(checkout);
    return checkout;
  });
}

export function attachCheckoutSession(checkoutId: string, sessionId: string) {
  return change((data) => {
    const checkout = data.checkouts.find((item) => item.id === checkoutId);
    if (!checkout) return null;
    if (checkout.sessionId && checkout.sessionId !== sessionId) return null;
    checkout.sessionId = sessionId;
    return checkout;
  });
}

export function checkoutForSession(sessionId: string) {
  return change((data) => {
    const checkout = data.checkouts.find((item) => item.sessionId === sessionId) ?? null;
    return checkout ? structuredClone(checkout) : null;
  });
}

export function paidPassForSession(sessionId: string) {
  return change((data) => {
    const checkout = data.checkouts.find((item) => item.sessionId === sessionId);
    if (!checkout || checkout.status !== "paid" || !checkout.orderId) return null;
    const order = data.orders.find((item) => item.id === checkout.orderId);
    const license = order ? data.licenses.find((item) => item.id === order.licenseId) : undefined;
    if (!order || !license || license.status !== "active") return null;
    return {
      code: license.code,
      email: order.email,
      parentName: order.parentName ?? checkout.parentName,
      location: order.location ?? checkout.location,
      santa: order.santa ?? checkout.santa,
    };
  });
}

export function fulfillPaidCheckout(input: {
  sessionId: string;
  checkoutId: string;
  amountCents: number | null;
  currency: string | null;
  email: string | null;
}) {
  return change((data) => {
    const checkout =
      data.checkouts.find((item) => item.sessionId === input.sessionId) ??
      data.checkouts.find((item) => item.id === input.checkoutId);
    if (!checkout) return { error: "missing" } as const;
    if (checkout.sessionId && checkout.sessionId !== input.sessionId) return { error: "mismatch" } as const;
    if (!checkout.sessionId) checkout.sessionId = input.sessionId;
    if (input.amountCents !== checkout.amountCents || input.currency !== checkout.currency) {
      return { error: "mismatch" } as const;
    }
    if (input.email && input.email.trim().toLowerCase() !== checkout.email.trim().toLowerCase()) {
      return { error: "mismatch" } as const;
    }
    if (checkout.status === "paid" && checkout.orderId) {
      const order = data.orders.find((item) => item.id === checkout.orderId);
      const license = order ? data.licenses.find((item) => item.id === order.licenseId) : undefined;
      if (!order || !license) return { error: "missing" } as const;
      return { order, license, checkout } as const;
    }

    const now = new Date().toISOString();
    const order: OrderRecord = {
      id: randomUUID(),
      email: checkout.email,
      createdAt: now,
      preview: false,
      childFirstName: null,
      deviceLabel: null,
      activatedAt: null,
      licenseId: randomUUID(),
      parentName: checkout.parentName,
      location: checkout.location,
      santa: checkout.santa,
      checkoutSessionId: input.sessionId,
      emailedAt: null,
      giftCode: checkout.giftCode ?? null,
    };
    const license: License = {
      id: order.licenseId,
      orderId: order.id,
      code: unusedCode(data),
      status: "active",
      createdAt: now,
      replacesId: null,
      replacedById: null,
    };
    data.licenses.push(license);
    data.orders.push(order);
    checkout.status = "paid";
    checkout.orderId = order.id;
    audit(data, {
      action: "registered",
      orderId: order.id,
      licenseId: license.id,
      reason: "Stripe confirmed payment for a Santa Pass.",
    });
    return { order, license, checkout } as const;
  });
}

export function failCheckout(sessionId: string) {
  return change((data) => {
    const checkout = data.checkouts.find((item) => item.sessionId === sessionId);
    if (!checkout || checkout.status === "paid") return null;
    checkout.status = "failed";
    return checkout;
  });
}

export function registerOrder(input: { email: string; code: string }) {
  return change((data) => {
    const existing = data.licenses.find((item) => item.code === input.code);
    if (existing) return data.orders.find((item) => item.id === existing.orderId) ?? null;
    const now = new Date().toISOString();
    const order: OrderRecord = {
      id: randomUUID(),
      email: input.email,
      createdAt: now,
      preview: true,
      childFirstName: null,
      deviceLabel: null,
      activatedAt: null,
      licenseId: randomUUID(),
    };
    const license: License = {
      id: order.licenseId,
      orderId: order.id,
      code: input.code,
      status: "active",
      createdAt: now,
      replacesId: null,
      replacedById: null,
    };
    data.licenses.push(license);
    data.orders.push(order);
    audit(data, {
      action: "registered",
      orderId: order.id,
      licenseId: license.id,
      reason: "Preview pass created on this machine.",
    });
    return order;
  });
}

function orderFor(data: OperationsData, license: License) {
  return data.orders.find((item) => item.id === license.orderId);
}

export function updateOrder(input: { code: string; childFirstName?: string; deviceLabel?: string; activatedAt?: string }) {
  return change((data) => {
    const license = data.licenses.find((item) => item.code === input.code);
    const order = license ? orderFor(data, license) : undefined;
    if (!order || !license || license.status !== "active") return null;
    if (input.childFirstName) order.childFirstName = input.childFirstName.slice(0, 40);
    if (input.deviceLabel) order.deviceLabel = input.deviceLabel.slice(0, 80);
    if (input.activatedAt) order.activatedAt = input.activatedAt;
    return order;
  });
}

export function revokeLicense(licenseId: string, reason: string) {
  return change((data) => {
    const license = data.licenses.find((item) => item.id === licenseId);
    const order = license ? orderFor(data, license) : undefined;
    if (!license || !order) return { error: "That license was not found." } as const;
    if (license.status !== "active") return { error: "Only an active license can be revoked." } as const;
    license.status = "revoked";
    audit(data, { action: "revoked", orderId: order.id, licenseId: license.id, reason });
    return { license, order } as const;
  });
}

export function reissueLicense(licenseId: string, reason: string) {
  return change((data) => {
    const license = data.licenses.find((item) => item.id === licenseId);
    const order = license ? orderFor(data, license) : undefined;
    if (!license || !order) return { error: "That license was not found." } as const;
    if (license.status === "replaced") return { error: "This license was already replaced." } as const;
    const now = new Date().toISOString();
    const next: License = {
      id: randomUUID(),
      orderId: order.id,
      code: unusedCode(data),
      status: "active",
      createdAt: now,
      replacesId: license.id,
      replacedById: null,
    };
    license.status = license.status === "revoked" ? "revoked" : "replaced";
    license.replacedById = next.id;
    if (license.status === "revoked") {
      next.replacesId = license.id;
    }
    data.licenses.push(next);
    order.licenseId = next.id;
    order.deviceLabel = null;
    order.activatedAt = null;
    audit(data, { action: "reissued", orderId: order.id, licenseId: next.id, reason });
    return { license: next, previous: license, order } as const;
  });
}

function unusedCode(data: OperationsData) {
  let next = code();
  while (data.licenses.some((item) => item.code === next)) next = code();
  return next;
}

function giftCodeValue() {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let body = "";
  for (const byte of bytes) body += alphabet[byte % alphabet.length];
  return `${productConfig.giftPrefix}-${body}`;
}

function unusedGiftCode(data: OperationsData) {
  let next = giftCodeValue();
  while (
    data.giftCards.some((item) => item.code === next) ||
    data.licenses.some((item) => item.code === next)
  ) {
    next = giftCodeValue();
  }
  return next;
}

export function createGiftCard(input: {
  recipientEmail?: string;
  recipientName?: string;
  note?: string;
}) {
  return change((data) => {
    const gift: GiftCardRecord = {
      id: randomUUID(),
      code: unusedGiftCode(data),
      status: "unused",
      createdAt: new Date().toISOString(),
      usedAt: null,
      orderId: null,
      recipientEmail: input.recipientEmail?.trim() || null,
      recipientName: input.recipientName?.trim() || null,
      note: input.note?.trim() || null,
      sentAt: null,
    };
    data.giftCards.push(gift);
    return gift;
  });
}

export function markGiftCardSent(giftId: string, recipientEmail: string, recipientName?: string) {
  return change((data) => {
    const gift = data.giftCards.find((item) => item.id === giftId);
    if (!gift) return { error: "That gift card was not found." } as const;
    if (gift.status !== "unused") return { error: "Only an unused gift card can be sent." } as const;
    gift.recipientEmail = recipientEmail.trim();
    if (recipientName?.trim()) gift.recipientName = recipientName.trim();
    gift.sentAt = new Date().toISOString();
    return { gift } as const;
  });
}

export function revokeGiftCard(giftId: string) {
  return change((data) => {
    const gift = data.giftCards.find((item) => item.id === giftId);
    if (!gift) return { error: "That gift card was not found." } as const;
    if (gift.status === "used") return { error: "A used gift card cannot be turned off." } as const;
    gift.status = "revoked";
    return { gift } as const;
  });
}

export function peekGiftCard(codeValue: string) {
  return change((data) => {
    const gift = data.giftCards.find((item) => item.code === codeValue.trim().toUpperCase());
    if (!gift) return { error: "That gift card code was not found." } as const;
    if (gift.status === "used") return { error: "That gift card has already been used." } as const;
    if (gift.status !== "unused") return { error: "That gift card is no longer available." } as const;
    return { valid: true, code: gift.code } as const;
  });
}

export function redeemGiftCard(input: {
  giftCode: string;
  email: string;
  parentName: string;
  location: string;
  santa: SantaLook;
}) {
  return change((data) => {
    const codeValue = input.giftCode.trim().toUpperCase();
    const gift = data.giftCards.find((item) => item.code === codeValue);
    if (!gift) return { error: "That gift card code was not found." } as const;
    if (gift.status === "used") return { error: "That gift card has already been used." } as const;
    if (gift.status !== "unused") return { error: "That gift card is no longer available." } as const;

    const now = new Date().toISOString();
    const checkout: CheckoutRecord = {
      id: randomUUID(),
      email: input.email,
      parentName: input.parentName,
      location: input.location,
      santa: input.santa,
      amountCents: 0,
      currency: productConfig.currency,
      sessionId: null,
      status: "paid",
      orderId: null,
      createdAt: now,
      giftCode: gift.code,
    };
    const order: OrderRecord = {
      id: randomUUID(),
      email: checkout.email,
      createdAt: now,
      preview: false,
      childFirstName: null,
      deviceLabel: null,
      activatedAt: null,
      licenseId: randomUUID(),
      parentName: checkout.parentName,
      location: checkout.location,
      santa: checkout.santa,
      checkoutSessionId: null,
      emailedAt: null,
      giftCode: gift.code,
    };
    const license: License = {
      id: order.licenseId,
      orderId: order.id,
      code: unusedCode(data),
      status: "active",
      createdAt: now,
      replacesId: null,
      replacedById: null,
    };
    checkout.orderId = order.id;
    gift.status = "used";
    gift.usedAt = now;
    gift.orderId = order.id;
    data.checkouts.push(checkout);
    data.licenses.push(license);
    data.orders.push(order);
    audit(data, {
      action: "registered",
      orderId: order.id,
      licenseId: license.id,
      reason: "A gift card opened a Santa Pass.",
    });
    return {
      gift,
      order,
      license,
      checkout,
      pass: {
        code: license.code,
        email: order.email,
        parentName: order.parentName ?? checkout.parentName,
        location: order.location ?? checkout.location,
        santa: order.santa ?? checkout.santa,
      },
    } as const;
  });
}

export function markOrderEmailed(orderId: string) {
  return change((data) => {
    const order = data.orders.find((item) => item.id === orderId);
    if (!order) return null;
    order.emailedAt = new Date().toISOString();
    return order;
  });
}

export function openVisit(codeValue: string) {
  return change((data) => {
    const license = data.licenses.find((item) => item.code === codeValue);
    const order = license ? orderFor(data, license) : undefined;
    if (!license || !order) return { error: "This pass is not on file." } as const;
    if (license.status === "used") return { error: "This code has already been used." } as const;
    if (license.status !== "active") return { error: "This Santa Pass has been turned off." } as const;
    if (!order.consentAt) return { error: "A parent needs to confirm the visit first." } as const;
    expireStaleVisits(data);
    pruneWaiting(data);
    if (openVisits(data).length >= productConfig.session.maxSimultaneous) {
      return { error: "All three Santas are talking right now. Please wait in line." } as const;
    }
    const line = lineStatus(data, codeValue);
    const scheduled = Boolean(order.appointmentStartUtc);
    if (scheduled) {
      const start = new Date(order.appointmentStartUtc as string).getTime();
      const early = productConfig.session.arrivalWindowMinutes * 60 * 1000;
      const nowMs = Date.now();
      if (nowMs < start - early) return { error: "The call page opens five minutes before the visit." } as const;
      if (nowMs > start + early) return { error: "This visit time has passed. Choose another time." } as const;
    } else if (!line.yourTurn) {
      return { error: "Santa is not ready for this code yet. Stay in line, or schedule a call." } as const;
    }
    data.waiting = data.waiting.filter((item) => item.code !== codeValue);
    const now = new Date().toISOString();
    const visit: VisitRecord = {
      id: randomUUID(),
      orderId: order.id,
      licenseId: license.id,
      conversationId: randomUUID(),
      startedAt: now,
      endedAt: null,
      status: "open",
      outcomeNote: "Visit opened. Santa is not connected yet.",
      videoMinutes: null,
      hostedMinutes: null,
      providerSessionId: null,
      providerConfirmed: false,
    };
    const conversation: ConversationRecord = { id: visit.conversationId, sessionId: visit.id, lines: [] };
    data.visits.unshift(visit);
    data.conversations.push(conversation);
    return { visit } as const;
  });
}

export function rememberProviderSession(visitId: string, providerSessionId: string) {
  return change((data) => {
    const visit = data.visits.find((item) => item.id === visitId);
    if (!visit || visit.status !== "open") return { error: "This visit was not found." } as const;
    visit.providerSessionId = providerSessionId;
    visit.outcomeNote = "Santa joined from LemonSlice.";
    const license = data.licenses.find((item) => item.id === visit.licenseId);
    if (license && license.status === "active") {
      license.status = "used";
      audit(data, {
        action: "used",
        orderId: visit.orderId,
        licenseId: license.id,
        reason: "The call connected, so this code cannot be used again.",
      });
    }
    return { visit } as const;
  });
}

export function addLine(input: { code: string; visitId: string; text: string; via: TranscriptLine["via"] }) {
  return change((data) => {
    const visit = data.visits.find((item) => item.id === input.visitId);
    const license = data.licenses.find((item) => item.code === input.code);
    if (!visit || !license || visit.licenseId !== license.id || (license.status !== "active" && license.status !== "used")) {
      return { error: "This visit cannot take a message." } as const;
    }
    if (visit.status !== "open") return { error: "This visit is already closed." } as const;
    const conversation = data.conversations.find((item) => item.id === visit.conversationId);
    if (!conversation) return { error: "The conversation record is missing." } as const;
    const line: TranscriptLine = {
      at: new Date().toISOString(),
      speaker: "child",
      text: input.text.slice(0, 280),
      via: input.via,
    };
    conversation.lines.push(line);
    return { line } as const;
  });
}

export function closeVisit(input: { code: string; visitId: string; status: Exclude<VisitStatus, "open" | "completed">; note: string }) {
  return change((data) => {
    const visit = data.visits.find((item) => item.id === input.visitId);
    const license = data.licenses.find((item) => item.code === input.code);
    if (!visit || !license || visit.licenseId !== license.id) return { error: "This visit was not found." } as const;
    if (visit.providerConfirmed) return { visit } as const;
    visit.status = input.status;
    visit.endedAt = new Date().toISOString();
    visit.outcomeNote = input.note;
    visit.providerConfirmed = false;
    return { visit } as const;
  });
}

export function reportProblem(input: { code: string; note: string }) {
  return change((data) => {
    const license = data.licenses.find((item) => item.code === input.code);
    const order = license ? orderFor(data, license) : undefined;
    if (!license || !order) return { error: "That code was not found." } as const;
    const problem: ProblemRecord = {
      id: randomUUID(),
      code: input.code,
      orderId: order.id,
      note: input.note.slice(0, 500),
      createdAt: new Date().toISOString(),
    };
    data.problems.unshift(problem);
    return { problem } as const;
  });
}

export function saveTestimonial(input: { code: string; stars: number; text: string; visitId?: string | null }) {
  return change((data) => {
    const license = data.licenses.find((item) => item.code === input.code);
    const order = license ? orderFor(data, license) : undefined;
    if (!license || !order) return { error: "That code was not found." } as const;
    if (license.status !== "active" && license.status !== "used") {
      return { error: "That code was not found." } as const;
    }
    const stars = Math.round(input.stars);
    if (stars < 1 || stars > 5) return { error: "Choose a star rating from 1 to 5." } as const;
    const text = input.text.trim().slice(0, 280);
    const existing = data.testimonials.find((item) => item.code === input.code);
    if (existing) {
      existing.stars = stars;
      existing.text = text;
      existing.visitId = input.visitId ?? existing.visitId;
      existing.createdAt = new Date().toISOString();
      return { testimonial: existing } as const;
    }
    const testimonial: TestimonialRecord = {
      id: randomUUID(),
      code: input.code,
      orderId: order.id,
      visitId: input.visitId ?? null,
      stars,
      text,
      createdAt: new Date().toISOString(),
    };
    data.testimonials.unshift(testimonial);
    return { testimonial } as const;
  });
}

function homepageList(data: OperationsData) {
  if (data.homepageNotes.length === 0) data.homepageNotes = defaultHomepageNotes.map((note) => ({ ...note }));
  return data.homepageNotes;
}

export function publishTestimonial(input: { testimonialId: string; name: string; by: string; quote?: string }) {
  return change((data) => {
    const testimonial = data.testimonials.find((item) => item.id === input.testimonialId);
    if (!testimonial) return { error: "That testimonial was not found." } as const;
    const quote = (input.quote ?? testimonial.text).trim();
    if (quote.length < 8) return { error: "A homepage note needs a few words from the family." } as const;
    const notes = homepageList(data);
    const already = notes.find((item) => item.testimonialId === testimonial.id);
    const next: HomepageNoteRecord = {
      id: already?.id ?? randomUUID(),
      quote: quote.slice(0, 280),
      name: input.name.trim().slice(0, 40) || "A Magical Hello family",
      by: input.by.trim().slice(0, 60) || "After a Santa call",
      testimonialId: testimonial.id,
    };
    if (already) {
      Object.assign(already, next);
      return { notes: structuredClone(notes) } as const;
    }
    if (notes.length >= 3) return { error: "The homepage holds three notes. Remove one first." } as const;
    notes.push(next);
    return { notes: structuredClone(notes) } as const;
  });
}

export function updateHomepageNote(input: { id: string; quote: string; name: string; by: string }) {
  return change((data) => {
    const notes = homepageList(data);
    const note = notes.find((item) => item.id === input.id);
    if (!note) return { error: "That homepage note was not found." } as const;
    const quote = input.quote.trim();
    if (quote.length < 8) return { error: "A homepage note needs a few words." } as const;
    note.quote = quote.slice(0, 280);
    note.name = input.name.trim().slice(0, 40) || "A Magical Hello family";
    note.by = input.by.trim().slice(0, 60) || "After a Santa call";
    return { notes: structuredClone(notes) } as const;
  });
}

export function removeHomepageNote(id: string) {
  return change((data) => {
    const notes = homepageList(data);
    data.homepageNotes = notes.filter((item) => item.id !== id);
    return { notes: structuredClone(data.homepageNotes) } as const;
  });
}
