/**
 * Stripe Checkout for one Santa Pass.
 * The secret key stays on the server. A code is created only after payment is confirmed.
 */

import { productConfig } from "@/lib/config";
import { checkoutBranding, stripeCheckoutBrand } from "@/lib/stripe/branding";
import { stripeClient } from "@/lib/stripe/client";
import type { SantaLook } from "@/lib/types";

const letters = "abcdefghijklmnopqrstuvwxyz";

function integrationIdentifier() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (const byte of bytes) suffix += letters[byte % letters.length];
  return `magicalhello_${suffix}`;
}

export async function createSantaPassCheckout(input: {
  checkoutId: string;
  email: string;
  parentName: string;
  location: string;
  santa: SantaLook;
  siteUrl: string;
}) {
  const stripe = stripeClient();
  const brand = await stripeCheckoutBrand(stripe, input.santa);
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      ui_mode: "hosted_page",
      managed_payments: { enabled: false },
      customer_email: input.email,
      client_reference_id: input.checkoutId,
      integration_identifier: integrationIdentifier(),
      metadata: {
        checkout_id: input.checkoutId,
        parent_name: input.parentName,
        postal_code: input.location,
        santa: input.santa,
      },
      branding_settings: {
        ...checkoutBranding,
        ...(brand.logoFileId ? { logo: { type: "file" as const, file: brand.logoFileId } } : {}),
      },
      custom_text: {
        submit: {
          message: "After payment, your secret code opens the waiting room for Santa.",
        },
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: productConfig.currency,
            unit_amount: productConfig.priceCents,
            product_data: {
              name: "Magical Hello Santa Pass",
              description:
                "Enjoy a four-minute conversation with Santa. One call that you and your child will always remember.",
              ...(brand.imageUrl ? { images: [brand.imageUrl] } : {}),
            },
          },
        },
      ],
      success_url: `${input.siteUrl}/waiting?checkout={CHECKOUT_SESSION_ID}`,
      cancel_url: `${input.siteUrl}/pay`,
    },
    { idempotencyKey: input.checkoutId },
  );

  if (!session.url) {
    throw new Error("Stripe did not open checkout.");
  }
  return { id: session.id, url: session.url };
}

export async function retrieveCheckoutSession(sessionId: string) {
  const stripe = stripeClient();
  return stripe.checkout.sessions.retrieve(sessionId);
}
