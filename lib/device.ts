export type Platform = "ios" | "android" | "desktop";

function isIpad() {
  return (
    /iPad/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iPhone|iPod/.test(ua) || isIpad()) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

/** Phone Santa is portrait. Tablet and computer Santa is 16:9, even if the window is narrow. */
export type SantaFrame = "portrait" | "wide";

export function santaFrame(): SantaFrame {
  if (typeof window === "undefined") return "portrait";
  if (isIpad()) return "wide";
  const platform = detectPlatform();
  if (platform === "desktop") return "wide";
  const shortSide = Math.min(window.screen.width, window.screen.height);
  if (platform === "android" && shortSide >= 768) return "wide";
  return "portrait";
}

export function describeDevice() {
  const platform = detectPlatform();
  if (platform === "ios") return isIpad() ? "this iPad" : "this iPhone";
  if (platform === "android") return "this Android device";
  return "this computer";
}

const DEVICE_KEY = "magical-hello-device";

export function getDeviceId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export function subscribeDevice() {
  return () => {};
}

export function getDeviceSnapshot() {
  return `${getDeviceId()}|${describeDevice()}`;
}

export function getServerDeviceSnapshot() {
  return "";
}
