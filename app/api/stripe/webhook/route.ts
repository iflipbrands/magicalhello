import { failCheckout } from "@/lib/operations/store";
import { stripeClient, stripeWebhookSecret } from "@/lib/stripe/client";
import { fulfillCheckoutSession } from "@/lib/stripe/fulfill";

export async function POST(request: Request) {
  const secret = stripeWebhookSecret();
  if (!secret) {
    return Response.json({ error: "Stripe webhook secret is not set." }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return Response.json({ error: "Missing Stripe signature." }, { status: 400 });
  }

  const payload = await request.text();
  let event;
  try {
    event = stripeClient().webhooks.constructEvent(payload, signature, secret);
  } catch {
    return Response.json({ error: "Stripe signature did not match." }, { status: 400 });
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded" ||
    event.type === "checkout.session.async_payment_failed"
  ) {
    const session = event.data.object;
    if (event.type === "checkout.session.async_payment_failed") {
      await failCheckout(session.id);
      return Response.json({ received: true });
    }
    const result = await fulfillCheckoutSession(session.id);
    if ("error" in result && result.error === "missing") {
      return Response.json({ error: "Checkout is not saved yet." }, { status: 500 });
    }
    if ("error" in result) {
      return Response.json({ error: "Checkout did not match the Santa Pass." }, { status: 409 });
    }
  }

  return Response.json({ received: true });
}
