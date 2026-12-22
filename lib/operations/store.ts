import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { productConfig } from "@/lib/config";
import type {
  AuditRecord,
  ConversationRecord,
  License,
  OperationsData,
  OrderRecord,
  TranscriptLine,
  VisitRecord,
  VisitStatus,
} from "@/lib/operations/types";

const filePath = path.join(process.cwd(), "data", "operations.json");
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const empty: OperationsData = {
  orders: [],
  licenses: [],
  visits: [],
  conversations: [],
  audit: [],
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
  return change((data) => structuredClone(data));
}

export function licenseStatus(codeValue: string) {
  return change((data) => data.licenses.find((item) => item.code === codeValue)?.status ?? "unknown");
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

export function openVisit(codeValue: string) {
  return change((data) => {
    const license = data.licenses.find((item) => item.code === codeValue);
    const order = license ? orderFor(data, license) : undefined;
    if (!license || !order) return { error: "This pass is not on file." } as const;
    if (license.status !== "active") return { error: "This Santa Pass has been turned off." } as const;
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
    return { visit } as const;
  });
}

export function addLine(input: { code: string; visitId: string; text: string; via: TranscriptLine["via"] }) {
  return change((data) => {
    const visit = data.visits.find((item) => item.id === input.visitId);
    const license = data.licenses.find((item) => item.code === input.code);
    if (!visit || !license || visit.licenseId !== license.id || license.status !== "active") {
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
