import { staffRequestAllowed } from "@/lib/operations/guard";
import { createGiftCard, markGiftCardSent, revokeGiftCard } from "@/lib/operations/store";
import { emailConfigured, sendGiftEmail } from "@/lib/email/brevo";

export async function POST(request: Request) {
  if (!staffRequestAllowed(request)) {
    return Response.json({ error: "Staff access is not open." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    action?: "create" | "send" | "revoke";
    giftId?: string;
    recipientEmail?: string;
    recipientName?: string;
    note?: string;
  } | null;

  if (body?.action === "create") {
    const gift = await createGiftCard({
      recipientEmail: body.recipientEmail,
      recipientName: body.recipientName,
      note: body.note,
    });
    if (gift.recipientEmail) {
      try {
        const sent = await sendGiftEmail({
          email: gift.recipientEmail,
          recipientName: gift.recipientName,
          code: gift.code,
          note: gift.note,
        });
        if (!sent.skipped) {
          const marked = await markGiftCardSent(gift.id, gift.recipientEmail, gift.recipientName ?? undefined);
          if (!("error" in marked)) return Response.json(marked);
        }
        return Response.json({ gift, warning: "The gift card was made. Connect Brevo to send it." });
      } catch {
        return Response.json({ gift, warning: "The gift card was made, but the email did not send." });
      }
    }
    return Response.json({ gift });
  }

  if (body?.action === "send") {
    const email = body.recipientEmail?.trim() ?? "";
    if (!body.giftId || !email.includes("@")) {
      return Response.json({ error: "Add the gift card and the email to send it to." }, { status: 400 });
    }
    if (!emailConfigured()) {
      return Response.json({ error: "Brevo is not connected yet." }, { status: 503 });
    }
    const marked = await markGiftCardSent(body.giftId, email, body.recipientName);
    if ("error" in marked) return Response.json(marked, { status: 409 });
    try {
      await sendGiftEmail({
        email,
        recipientName: body.recipientName,
        code: marked.gift.code,
        note: marked.gift.note,
      });
    } catch {
      return Response.json({ error: "The gift card email did not send." }, { status: 502 });
    }
    return Response.json(marked);
  }

  if (body?.action === "revoke") {
    if (!body.giftId) return Response.json({ error: "Choose a gift card first." }, { status: 400 });
    const result = await revokeGiftCard(body.giftId);
    if ("error" in result) return Response.json(result, { status: 409 });
    return Response.json(result);
  }

  return Response.json({ error: "Choose a gift card action." }, { status: 400 });
}
