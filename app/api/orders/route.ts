import { registerOrder, updateOrder } from "@/lib/operations/store";

function previewClosed() {
  return process.env.NODE_ENV === "production";
}

export async function POST(request: Request) {
  if (previewClosed()) {
    return Response.json({ error: "Orders are recorded after payment is connected." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as { email?: string; code?: string } | null;
  const email = body?.email?.trim() ?? "";
  const code = body?.code?.trim().toUpperCase() ?? "";
  if (!email.includes("@") || code.length < 8) {
    return Response.json({ error: "A pass needs an email and a code." }, { status: 400 });
  }
  const order = await registerOrder({ email, code });
  return Response.json({ orderId: order?.id ?? null });
}

export async function PATCH(request: Request) {
  if (previewClosed()) {
    return Response.json({ error: "Orders are recorded after payment is connected." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as {
    code?: string;
    childFirstName?: string;
    deviceLabel?: string;
    activatedAt?: string;
  } | null;
  const code = body?.code?.trim().toUpperCase() ?? "";
  if (!code) return Response.json({ error: "Missing code." }, { status: 400 });
  const order = await updateOrder({
    code,
    childFirstName: body?.childFirstName,
    deviceLabel: body?.deviceLabel,
    activatedAt: body?.activatedAt,
  });
  if (!order) return Response.json({ error: "That pass is not active." }, { status: 409 });
  return Response.json({ ok: true });
}
