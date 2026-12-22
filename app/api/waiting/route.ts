import { connection } from "next/server";
import { joinWaiting, leaveWaiting, readWaiting, saveCallConsent } from "@/lib/operations/store";

function codeFrom(body: { code?: string } | null) {
  return body?.code?.trim().toUpperCase() ?? "";
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => null)) as {
    code?: string;
    action?: string;
  } | null;
  const code = codeFrom(body);
  if (!code) return Response.json({ error: "Missing code." }, { status: 400 });

  if (body?.action === "consent") {
    const order = await saveCallConsent(code);
    if (!order) return Response.json({ error: "That pass is not active." }, { status: 409 });
    return Response.json({ ok: true });
  }

  if (body?.action === "leave") {
    await leaveWaiting(code);
    return Response.json({ ok: true });
  }

  const result = body?.action === "join" ? await joinWaiting(code) : await readWaiting(code);
  if ("error" in result) return Response.json(result, { status: 409 });
  return Response.json(result);
}
