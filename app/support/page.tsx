import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { productConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Support" };

export default function SupportPage() {
  return (
    <LegalPage
      title="Support"
      lede="Write to us with your activation code if a pass, a time, or a device needs help. Please do not send a child’s full name, address, school, or a recording."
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
        <li>A receipt or activation code that did not arrive, once email is connected.</li>
        <li>A scheduled time, including the arrival window and rescheduling.</li>
        <li>A code that was activated on the wrong device. Customers cannot reset a code themselves.</li>
      </ul>
      <p>The live Santa video and payment are not connected in this preview.</p>
    </LegalPage>
  );
}
