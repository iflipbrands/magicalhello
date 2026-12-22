import { connection } from "next/server";
import { saveTestimonial } from "@/lib/operations/store";

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => null)) as {
    code?: string;
    stars?: number;
    text?: string;
    visitId?: string;
  } | null;
  const code = body?.code?.trim().toUpperCase() ?? "";
  const stars = Number(body?.stars);
  const text = body?.text?.trim() ?? "";
  if (!code) return Response.json({ error: "Enter your secret code." }, { status: 400 });
  if (!Number.isFinite(stars)) return Response.json({ error: "Choose a star rating from 1 to 5." }, { status: 400 });
  const result = await saveTestimonial({ code, stars, text, visitId: body?.visitId ?? null });
  if ("error" in result) return Response.json(result, { status: 404 });
  return Response.json({ ok: true });
}
