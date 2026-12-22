"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";

const STORAGE_KEY = "magical-hello-motion";
const listeners = new Set<() => void>();
let preference: "on" | "off" | "system" | null = null;
let watching = false;

function readPreference() {
  if (preference !== null) return preference;
  const stored = localStorage.getItem(STORAGE_KEY);
  preference = stored === "on" || stored === "off" ? stored : "system";
  return preference;
}

function notifyMotion() {
  listeners.forEach((listener) => listener());
}

function subscribeMotion(listener: () => void) {
  listeners.add(listener);
  if (!watching) {
    watching = true;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    media.addEventListener("change", notifyMotion);
    window.addEventListener("storage", (event) => {
      if (event.key !== STORAGE_KEY) return;
      preference = event.newValue === "on" || event.newValue === "off" ? event.newValue : "system";
      notifyMotion();
    });
  }
  return () => listeners.delete(listener);
}

function motionSnapshot() {
  const choice = readPreference();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const snow = choice === "on" || (choice !== "off" && !reduce);
  return `${snow ? "snow" : "still"}:${reduce ? "reduce" : "ok"}`;
}

function setSnowPreference(next: boolean) {
  preference = next ? "on" : "off";
  localStorage.setItem(STORAGE_KEY, preference);
  notifyMotion();
}

type MotionContextValue = {
  ready: boolean;
  snow: boolean;
  systemReduce: boolean;
  setSnow: (next: boolean) => void;
};

const MotionContext = createContext<MotionContextValue | null>(null);

export function MotionProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribeMotion, motionSnapshot, () => "pending");
  const ready = snapshot !== "pending";
  const snow = snapshot.startsWith("snow");
  const systemReduce = snapshot.endsWith("reduce");

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.motion = snow ? "snow" : "still";
  }, [ready, snow]);

  return (
    <MotionContext.Provider value={{ ready, snow, systemReduce, setSnow: setSnowPreference }}>
      {children}
    </MotionContext.Provider>
  );
}

export function useMotion() {
  const value = useContext(MotionContext);
  if (!value) throw new Error("useMotion must be used within MotionProvider");
  return value;
}
