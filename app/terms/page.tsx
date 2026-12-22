import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { productConfig } from "@/lib/config";
import { formatDuration, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  const length = formatDuration(productConfig.session.durationSeconds);
  return (
    <LegalPage
      title="Terms"
      lede="These terms describe how a Santa Pass works. Have them reviewed before you accept payment."
    >
      <h2>The visit</h2>
      <p>
        A Santa Pass is a live, AI-powered conversation of {length}. Santa listens and responds. He does not
        promise that a particular gift will arrive. A parent or guardian starts the visit and stays with the child.
      </p>
      <h2>The secret code</h2>
      <p>
        Each Santa Pass has a secret code. Keep it private and do not share it. On the waiting room, the family enters
        that code. The call works on a phone, tablet, or computer. If Magical Hello turns a code off, staff do it from a
        private admin tool and record the reason.
      </p>
      <h2>Appointments</h2>
      <p>
        Visits are by appointment. There is no waiting room. Only {productConfig.session.maxSimultaneous} visits can
        run at once, and each child has a separate conversation. A scheduled visit includes a{" "}
        {productConfig.session.arrivalWindowMinutes}-minute arrival window. If you do not join in that window, the time
        is released. You can reschedule only to a time that is still open. The original time is held until the new one
        is confirmed, and it is not guaranteed after you give it up.
      </p>
      <p>
        Magical Hello cannot ring like a phone call when the browser is closed. Please open the call page five minutes
        before the scheduled time.
      </p>
      <h2>Payment</h2>
      <p>
        The displayed price is {formatMoney(productConfig.priceCents)} until it is changed in product settings. A
        real activation code is created only after Stripe confirms payment. Refunds, if offered, will be described at
        checkout before you pay.
      </p>
      <h2>This preview</h2>
      <p>
        Payment is handled by Stripe. A Santa Pass code is created only after Stripe confirms payment. Times saved
        on this device do not reserve a seat for other families until the schedule is connected.
      </p>
      <p>
        Questions: {productConfig.supportEmail}. Last updated December 16, 2026.
      </p>
    </LegalPage>
  );
}
