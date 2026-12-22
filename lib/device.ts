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

const PHONE_FRAME_QUERY = "(min-width: 768px) and (min-height: 600px)";

/** Tablet and computer show the 9:16 call inside a phone. A real phone fills the screen. */
export function subscribePhoneFrame(listener: () => void) {
  const media = window.matchMedia(PHONE_FRAME_QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

export function getPhoneFrameSnapshot() {
  return window.matchMedia(PHONE_FRAME_QUERY).matches;
}

export function getServerPhoneFrameSnapshot() {
  return false;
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
