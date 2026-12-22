import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { productConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      lede="Magical Hello is a Christmas conversation between a child and Santa, started and supervised by a parent. We collect only what that visit needs."
    >
      <h2>What a parent provides</h2>
      <p>
        A name, an email address, and a zip code or postal code, so the visit can be planned for the right part of
        the day, and which Santa the parent chose. We do not gather the child’s name or other details about the child.
        We do not ask for a last name, street address, school, or phone number, and Santa is instructed not to ask the
        child for those things.
      </p>
      <h2>Artificial intelligence</h2>
      <p>
        The live visit uses one hosted AI service for Santa’s video, voice, speech recognition, and replies. Parents
        are told this before the visit. Santa is instructed not to ask a child for private details, and not to promise
        a particular gift.
      </p>
      <h2>The words of a visit</h2>
      <p>
        Magical Hello keeps a text copy of what the child and Santa say, including messages that are typed, so support
        can look up that conversation by its id. Audio and video of the visit are not stored. The microphone is used
        while the conversation is open so Santa can hear the child.
      </p>
      <h2>Who can see it</h2>
      <p>
        One family’s details are not shown to another family. Access to customer information is limited to operating
        the visit and to support. Administrative changes to an activation code are recorded with a reason.
      </p>
      <h2>How long it is kept</h2>
      <p>
        The intended policy is to keep the pass and the appointment only as long as needed
        for the Christmas season and for support, then delete them. A parent can ask for deletion by emailing{" "}
        {productConfig.supportEmail}. Have this policy reviewed before paid launch.
      </p>
      <h2>This preview</h2>
      <p>
        The preview does not send the form to a Magical Hello server. The pass and device id stay in
        this browser’s local storage. You can discard the preview on the purchase screen or clear the site data in the
        browser. No card is charged, and no audio is recorded.
      </p>
      <p>Last updated December 16, 2026.</p>
    </LegalPage>
  );
}
