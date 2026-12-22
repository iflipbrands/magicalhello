import { connection } from "next/server";
import { lookupCall } from "@/lib/operations/store";

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => null)) as { code?: string } | null;
  const code = body?.code?.trim().toUpperCase() ?? "";
  if (!code) return Response.json({ error: "Enter your secret code." }, { status: 400 });
  const result = await lookupCall(code);
  if ("error" in result) return Response.json(result, { status: 404 });
  return Response.json(result);
}
