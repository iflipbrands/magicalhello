import { createPendingCheckout, attachCheckoutSession } from "@/lib/operations/store";
import { createSantaPassCheckout } from "@/lib/stripe/checkout";
import { stripeConfigured } from "@/lib/stripe/client";
import type { SantaLook } from "@/lib/types";

function siteUrl(request: Request) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  return new URL(request.url).origin;
}

function santaLook(value: unknown): SantaLook | null {
  return value === "classic" || value === "black" ? value : null;
}

export async function POST(request: Request) {
  if (!stripeConfigured()) {
    return Response.json({ error: "Stripe is not connected yet." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    email?: string;
    parentName?: string;
    location?: string;
    santa?: string;
  } | null;

  const email = body?.email?.trim() ?? "";
  const parentName = body?.parentName?.trim() ?? "";
  const location = body?.location?.trim() ?? "";
  const santa = santaLook(body?.santa);
  if (!email.includes("@") || parentName.length < 1 || location.length < 3 || !santa) {
    return Response.json({ error: "Payment needs the parent details and a Santa." }, { status: 400 });
  }

  const checkout = await createPendingCheckout({ email, parentName, location, santa });
  try {
    const session = await createSantaPassCheckout({
      checkoutId: checkout.id,
      email,
      parentName,
      location,
      santa,
      siteUrl: siteUrl(request),
    });
    const attached = await attachCheckoutSession(checkout.id, session.id);
    if (!attached) {
      return Response.json({ error: "Checkout could not be saved." }, { status: 500 });
    }
    return Response.json({ url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stripe did not open checkout.";
    return Response.json({ error: message }, { status: 502 });
  }
}
