import { connection } from "next/server";
import { reportProblem } from "@/lib/operations/store";

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => null)) as { code?: string; note?: string } | null;
  const code = body?.code?.trim().toUpperCase() ?? "";
  const note = body?.note?.trim() ?? "";
  if (!code) return Response.json({ error: "Enter your secret code." }, { status: 400 });
  if (note.length < 8) return Response.json({ error: "Tell us what happened on the call." }, { status: 400 });
  const result = await reportProblem({ code, note });
  if ("error" in result) return Response.json(result, { status: 404 });
  return Response.json({ ok: true });
}
