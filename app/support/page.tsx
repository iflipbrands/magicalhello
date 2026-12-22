import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { productConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Support" };

export default function SupportPage() {
  return (
    <LegalPage
      title="Support"
      lede="Write to us with your secret code if a pass, a time, or a call needs help. Please do not send a child’s full name, address, school, or a recording."
    >
      <h2>Contact</h2>
      <p>
        Use the chat button to talk with us or leave a message, or email{" "}
        <a className="font-semibold text-pine" href={`mailto:${productConfig.supportEmail}`}>
          {productConfig.supportEmail}
        </a>
        . Chat is answered from 9:00 AM to 7:00 PM Pacific. Outside those hours, leave a message.
      </p>
      <h2>What we can help with</h2>
      <ul>
        <li>A payment that went through, if the waiting room did not open.</li>
        <li>A scheduled time, including the arrival window and rescheduling.</li>
        <li>A code that cannot start the call. Staff can give another try when the visit did not work.</li>
      </ul>
      <p>A Santa Pass is created after Stripe confirms payment. After payment, the waiting room shows the secret code.</p>
    </LegalPage>
  );
}
