import { redeemGiftCard, markOrderEmailed } from "@/lib/operations/store";
import { sendPassEmail } from "@/lib/email/brevo";
import type { SantaLook } from "@/lib/types";

function santaLook(value: unknown): SantaLook | null {
  return value === "classic" || value === "black" ? value : null;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    parentName?: string;
    location?: string;
    santa?: string;
    giftCode?: string;
  } | null;

  const email = body?.email?.trim() ?? "";
  const parentName = body?.parentName?.trim() ?? "";
  const location = body?.location?.trim() ?? "";
  const santa = santaLook(body?.santa);
  const giftCode = body?.giftCode?.trim() ?? "";
  if (!email.includes("@") || parentName.length < 1 || location.length < 3 || !santa || giftCode.length < 6) {
    return Response.json({ error: "A gift card needs the parent details, a Santa, and the gift code." }, { status: 400 });
  }

  const result = await redeemGiftCard({ giftCode, email, parentName, location, santa });
  if ("error" in result) return Response.json(result, { status: 409 });

  try {
    const sent = await sendPassEmail({
      email: result.pass.email,
      parentName: result.pass.parentName,
      code: result.pass.code,
    });
    if (!sent.skipped) await markOrderEmailed(result.order.id);
  } catch {
    // The pass is already created. Email can be retried from the saved order.
  }

  return Response.json({ pass: result.pass });
}
