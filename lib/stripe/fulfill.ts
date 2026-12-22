import { productConfig } from "@/lib/config";
import { sendPassEmail } from "@/lib/email/brevo";
import { failCheckout, fulfillPaidCheckout, markOrderEmailed } from "@/lib/operations/store";
import { retrieveCheckoutSession } from "@/lib/stripe/checkout";

export async function fulfillCheckoutSession(sessionId: string) {
  const session = await retrieveCheckoutSession(sessionId);
  const checkoutId = session.metadata?.checkout_id || session.client_reference_id || "";
  if (!checkoutId) return { error: "missing" } as const;

  if (session.payment_status === "unpaid") {
    return { status: "unpaid" } as const;
  }
  if (session.status === "expired" || session.payment_status === "unpaid") {
    await failCheckout(session.id);
    return { status: "failed" } as const;
  }
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    return { status: "pending" } as const;
  }
  if (session.amount_total !== productConfig.priceCents || session.currency !== productConfig.currency) {
    return { error: "mismatch" } as const;
  }

  const result = await fulfillPaidCheckout({
    sessionId: session.id,
    checkoutId,
    amountCents: session.amount_total,
    currency: session.currency,
    email: session.customer_details?.email ?? session.customer_email,
  });
  if ("error" in result) return result;
  if (!result.order.emailedAt) {
    try {
      const sent = await sendPassEmail({
        email: result.order.email,
        parentName: result.order.parentName,
        code: result.license.code,
      });
      if (!sent.skipped) await markOrderEmailed(result.order.id);
    } catch {
      // Payment is already confirmed. The waiting room still shows the code.
    }
  }
  return { status: "paid", orderId: result.order.id } as const;
}
