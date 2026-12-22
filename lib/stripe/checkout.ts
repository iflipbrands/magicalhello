/**
 * Stripe Checkout, prepared and not called.
 * A charge starts only after STRIPE_SECRET_KEY is approved and this function
 * is wired to the purchase button. The secret never reaches the browser.
 *
 * POST https://api.stripe.com/v1/checkout/sessions
 * mode=payment, one Santa Pass line at productConfig.priceCents.
 */

import { productConfig } from "@/lib/config";

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export async function createSantaPassCheckout(input: { email: string; siteUrl: string }) {
  if (typeof window !== "undefined") {
    throw new Error("Stripe checkout stays on the server.");
  }
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    throw new Error("Set STRIPE_SECRET_KEY before accepting payment.");
  }

  const body = new URLSearchParams({
    mode: "payment",
    customer_email: input.email,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": productConfig.currency,
    "line_items[0][price_data][unit_amount]": String(productConfig.priceCents),
    "line_items[0][price_data][product_data][name]": "Magical Hello Santa Pass",
    success_url: `${input.siteUrl}/pass?checkout={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.siteUrl}/purchase`,
  });

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  const payload = (await response.json()) as { url?: string; error?: { message?: string } };
  if (!response.ok || !payload.url) {
    throw new Error(payload.error?.message || "Stripe did not open checkout.");
  }
  return { url: payload.url };
}
