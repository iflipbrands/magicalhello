/**
 * Brevo transactional email. The API key stays on the server.
 * If Brevo is not connected yet, sending is skipped and the pass is still created.
 */

import { productConfig } from "@/lib/config";

export function emailConfigured() {
  return Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM);
}

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "";
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function sendEmail(input: { to: string; toName?: string | null; subject: string; html: string; text: string }) {
  if (!emailConfigured()) return { skipped: true } as const;
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": process.env.BREVO_API_KEY ?? "",
    },
    body: JSON.stringify({
      sender: { name: productConfig.name, email: process.env.EMAIL_FROM },
      to: [{ email: input.to, name: input.toName || undefined }],
      subject: input.subject,
      htmlContent: input.html,
      textContent: input.text,
    }),
  });
  if (!response.ok) {
    throw new Error("Brevo did not send the email.");
  }
  return { skipped: false } as const;
}

export async function sendPassEmail(input: {
  email: string;
  parentName?: string | null;
  code: string;
}) {
  const waiting = siteUrl() ? `${siteUrl()}/waiting` : "/waiting";
  const hello = input.parentName?.trim() ? `Hello ${input.parentName.trim()},` : "Hello,";
  const text = `${hello}

Your Magical Hello Santa Pass is ready.

Your secret code is ${input.code}.

Keep that code private. Open the waiting room and enter it when you are ready for Santa:
${waiting}

A parent needs to stay with the child. Each call is up to four minutes.

Magical Hello
${productConfig.supportEmail}`;

  return sendEmail({
    to: input.email,
    toName: input.parentName,
    subject: "Your Magical Hello Santa Pass code",
    text,
    html: `<p>${escapeHtml(hello)}</p>
<p>Your Magical Hello Santa Pass is ready.</p>
<p>Your secret code is <strong>${escapeHtml(input.code)}</strong>.</p>
<p>Keep that code private. Open the waiting room and enter it when you are ready for Santa:<br><a href="${escapeHtml(waiting)}">${escapeHtml(waiting)}</a></p>
<p>A parent needs to stay with the child. Each call is up to four minutes.</p>
<p>Magical Hello<br>${escapeHtml(productConfig.supportEmail)}</p>`,
  });
}

export async function sendGiftEmail(input: {
  email: string;
  recipientName?: string | null;
  code: string;
  note?: string | null;
}) {
  const pay = siteUrl() ? `${siteUrl()}/purchase` : "/purchase";
  const hello = input.recipientName?.trim() ? `Hello ${input.recipientName.trim()},` : "Hello,";
  const note = input.note?.trim() ? `\n\n${input.note.trim()}` : "";
  const text = `${hello}

Someone sent you a Magical Hello Santa call.${note}

Your gift card code is ${input.code}.

Start here, fill in the parent details, and enter the gift card on the payment page. The call will be covered:
${pay}

Magical Hello
${productConfig.supportEmail}`;

  return sendEmail({
    to: input.email,
    toName: input.recipientName,
    subject: "A Magical Hello Santa call, just for you",
    text,
    html: `<p>${escapeHtml(hello)}</p>
<p>Someone sent you a Magical Hello Santa call.</p>
${input.note?.trim() ? `<p>${escapeHtml(input.note.trim())}</p>` : ""}
<p>Your gift card code is <strong>${escapeHtml(input.code)}</strong>.</p>
<p>Start here, fill in the parent details, and enter the gift card on the payment page. The call will be covered:<br><a href="${escapeHtml(pay)}">${escapeHtml(pay)}</a></p>
<p>Magical Hello<br>${escapeHtml(productConfig.supportEmail)}</p>`,
  });
}
