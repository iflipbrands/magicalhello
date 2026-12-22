import { connection } from "next/server";
import { staffRequestAllowed } from "@/lib/operations/guard";
import { publishTestimonial, removeHomepageNote, updateHomepageNote } from "@/lib/operations/store";

export async function POST(request: Request) {
  await connection();
  if (!staffRequestAllowed(request)) {
    return Response.json({ error: "Staff access is not open." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as {
    action?: "publish" | "update" | "remove";
    testimonialId?: string;
    id?: string;
    quote?: string;
    name?: string;
    by?: string;
  } | null;

  if (body?.action === "publish") {
    if (!body.testimonialId) return Response.json({ error: "Choose a testimonial first." }, { status: 400 });
    const result = await publishTestimonial({
      testimonialId: body.testimonialId,
      name: body.name ?? "",
      by: body.by ?? "",
      quote: body.quote,
    });
    if ("error" in result) return Response.json(result, { status: 409 });
    return Response.json(result);
  }

  if (body?.action === "update") {
    if (!body.id) return Response.json({ error: "Choose a homepage note first." }, { status: 400 });
    const result = await updateHomepageNote({
      id: body.id,
      quote: body.quote ?? "",
      name: body.name ?? "",
      by: body.by ?? "",
    });
    if ("error" in result) return Response.json(result, { status: 409 });
    return Response.json(result);
  }

  if (body?.action === "remove") {
    if (!body.id) return Response.json({ error: "Choose a homepage note first." }, { status: 400 });
    const result = await removeHomepageNote(body.id);
    return Response.json(result);
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}
