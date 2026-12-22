import type { ChildProfile, SantaLook } from "@/lib/types";

export type CheckoutDraft = {
  parentName: string;
  email: string;
  location: string;
  santa: SantaLook | null;
  child: ChildProfile | null;
};

const KEY = "magical-hello-checkout-v1";

let snapshot: CheckoutDraft | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function parse(raw: string | null): CheckoutDraft | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as CheckoutDraft;
    if (!value || typeof value.parentName !== "string" || typeof value.email !== "string") return null;
    return {
      parentName: value.parentName,
      email: value.email,
      location: typeof value.location === "string" ? value.location : "",
      santa: value.santa === "classic" || value.santa === "black" ? value.santa : null,
      child: value.child ?? null,
    };
  } catch {
    return null;
  }
}

function read() {
  if (loaded) return snapshot;
  loaded = true;
  if (typeof window === "undefined") return snapshot;
  snapshot = parse(sessionStorage.getItem(KEY));
  return snapshot;
}

function emit(next: CheckoutDraft | null) {
  snapshot = next;
  loaded = true;
  if (typeof window !== "undefined") {
    if (next) sessionStorage.setItem(KEY, JSON.stringify(next));
    else sessionStorage.removeItem(KEY);
  }
  listeners.forEach((listener) => listener());
}

export function subscribeCheckout(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCheckoutSnapshot() {
  return read();
}

export function getServerCheckoutSnapshot() {
  return null;
}

export function saveCheckoutDraft(patch: Partial<CheckoutDraft>) {
  const current = read() ?? {
    parentName: "",
    email: "",
    location: "",
    santa: null,
    child: null,
  };
  emit({ ...current, ...patch });
}
