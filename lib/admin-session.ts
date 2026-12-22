import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";

const cookieName = "mh_admin";
const weekSeconds = 60 * 60 * 24 * 7;

export function adminCookieName() {
  return cookieName;
}

export function adminSessionSeconds() {
  return weekSeconds;
}

export function adminLockConfigured() {
  return Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH && process.env.ADMIN_SESSION_SECRET);
}

export function passwordMatches(email: string, password: string) {
  const expected = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const stored = process.env.ADMIN_PASSWORD_HASH ?? "";
  if (!expected || !stored.includes(":")) return false;
  if (email.trim().toLowerCase() !== expected) return false;
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const actual = scryptSync(password, salt, 32);
  const previous = Buffer.from(hash, "hex");
  if (actual.length !== previous.length) return false;
  return timingSafeEqual(actual, previous);
}

export function createSessionToken() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("Set ADMIN_SESSION_SECRET before signing in.");
  const body = Buffer.from(JSON.stringify({ exp: Date.now() + weekSeconds * 1000 })).toString("base64url");
  const signature = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function sessionTokenValid(token: string | undefined) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || !token || !token.includes(".")) return false;
  const [body, signature] = token.split(".");
  if (!body || !signature) return false;
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return false;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as { exp?: number };
    return typeof payload.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}

export function sessionTokenFromRequest(request: Request) {
  const header = request.headers.get("cookie") ?? "";
  const pair = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`));
  return pair?.slice(cookieName.length + 1);
}
