import { connection } from "next/server";
import { saveCallAppointment, saveCallConsent } from "@/lib/operations/store";

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => null)) as {
    code?: string;
    startUtc?: string;
    endUtc?: string;
    timezone?: string;
    consent?: boolean;
  } | null;
  const code = body?.code?.trim().toUpperCase() ?? "";
  if (!code) return Response.json({ error: "Missing code." }, { status: 400 });

  if (body?.consent) {
    const order = await saveCallConsent(code);
    if (!order) return Response.json({ error: "That pass is not active." }, { status: 409 });
    return Response.json({ ok: true });
  }

  const startUtc = body?.startUtc?.trim() ?? "";
  const endUtc = body?.endUtc?.trim() ?? "";
  const timezone = body?.timezone?.trim() ?? "";
  if (!startUtc || !endUtc || !timezone || Number.isNaN(new Date(startUtc).getTime())) {
    return Response.json({ error: "Choose a time first." }, { status: 400 });
  }
  const order = await saveCallAppointment({ code, startUtc, endUtc, timezone });
  if (!order) return Response.json({ error: "That pass is not active." }, { status: 409 });
  return Response.json({ ok: true });
}
