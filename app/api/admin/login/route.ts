import { NextResponse } from "next/server";
import {
  adminCookieName,
  adminLockConfigured,
  adminSessionSeconds,
  createSessionToken,
  passwordMatches,
} from "@/lib/admin-session";

const failures = new Map<string, { count: number; until: number }>();

export async function POST(request: Request) {
  if (!adminLockConfigured()) {
    return NextResponse.json({ error: "The admin lock is not set up on this server." }, { status: 503 });
  }

  const address = request.headers.get("x-forwarded-for") ?? "local";
  const recent = failures.get(address);
  if (recent && recent.until > Date.now()) {
    return NextResponse.json({ error: "Wait a moment, then try again." }, { status: 429 });
  }

  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
  if (!passwordMatches(body?.email ?? "", body?.password ?? "")) {
    const count = (recent?.count ?? 0) + 1;
    failures.set(address, { count, until: count >= 8 ? Date.now() + 60_000 : 0 });
    return NextResponse.json({ error: "That sign-in did not work." }, { status: 401 });
  }

  failures.delete(address);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(adminCookieName(), createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: adminSessionSeconds(),
  });
  return response;
}
