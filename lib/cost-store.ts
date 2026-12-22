import { defaultCostAssumptions, type CostAssumptions } from "@/lib/provider-costs";

const key = "magical-hello-cost-assumptions-v1";
const listeners = new Set<() => void>();

function clamp(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function normalizeAssumptions(input: Partial<CostAssumptions> | null): CostAssumptions {
  const base = { ...defaultCostAssumptions, ...input };
  return {
    planName: base.planName.trim() || defaultCostAssumptions.planName,
    subscriptionCents: clamp(Math.round(base.subscriptionCents), 0, 100000),
    includedVideoMinutes: clamp(base.includedVideoMinutes, 0, 100000),
    includedVideoCreditCentsPerMinute: clamp(Math.round(base.includedVideoCreditCentsPerMinute), 0, 10000),
    additionalVideoCentsPerMinute: clamp(Math.round(base.additionalVideoCentsPerMinute), 0, 10000),
    hostedConversationCentsPerMinute: clamp(Math.round(base.hostedConversationCentsPerMinute), 0, 10000),
    maxSimultaneous: clamp(Math.round(base.maxSimultaneous), 1, 100),
    providerMaxSessionMinutes: clamp(base.providerMaxSessionMinutes, 1, 240),
    variableTargetCents: clamp(Math.round(base.variableTargetCents), 1, 100000),
  };
}

function read(): CostAssumptions {
  if (typeof window === "undefined") return defaultCostAssumptions;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return defaultCostAssumptions;
    return normalizeAssumptions(JSON.parse(raw) as Partial<CostAssumptions>);
  } catch {
    return defaultCostAssumptions;
  }
}

let snapshot = defaultCostAssumptions;
let hydrated = false;

function emit(next: CostAssumptions) {
  snapshot = next;
  hydrated = true;
  window.localStorage.setItem(key, JSON.stringify(next));
  listeners.forEach((listener) => listener());
}

export function subscribeCosts(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCostSnapshot() {
  if (!hydrated) {
    snapshot = read();
    hydrated = true;
  }
  return snapshot;
}

export function getServerCostSnapshot() {
  return defaultCostAssumptions;
}

export function saveCostAssumptions(next: CostAssumptions) {
  emit(normalizeAssumptions(next));
}

export function resetCostAssumptions() {
  emit(defaultCostAssumptions);
}
