import { connection } from "next/server";
import { paidPassForSession } from "@/lib/operations/store";
import { retrieveCheckoutSession } from "@/lib/stripe/checkout";
import { stripeConfigured } from "@/lib/stripe/client";

export async function GET(request: Request) {
  await connection();
  if (!stripeConfigured()) {
    return Response.json({ error: "Stripe is not connected yet." }, { status: 503 });
  }

  const sessionId = new URL(request.url).searchParams.get("session_id")?.trim() ?? "";
  if (!sessionId.startsWith("cs_")) {
    return Response.json({ error: "Missing checkout." }, { status: 400 });
  }

  let session;
  try {
    session = await retrieveCheckoutSession(sessionId);
  } catch {
    return Response.json({ error: "That checkout was not found." }, { status: 404 });
  }
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    return Response.json({ status: session.status === "expired" ? "failed" : "pending" });
  }

  const pass = await paidPassForSession(session.id);
  if (!pass) return Response.json({ status: "confirming" });
  return Response.json({ status: "paid", pass });
}
