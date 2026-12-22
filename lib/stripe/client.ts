import Stripe from "stripe";

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function stripeClient() {
  if (typeof window !== "undefined") {
    throw new Error("Stripe stays on the server.");
  }
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    throw new Error("Set STRIPE_SECRET_KEY before accepting payment.");
  }
  return new Stripe(secret);
}

export function stripeWebhookSecret() {
  return process.env.STRIPE_WEBHOOK_SECRET ?? "";
}
