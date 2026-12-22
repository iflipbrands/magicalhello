"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { FlowIntro } from "@/components/flow/flow-intro";
import { PassGate } from "@/components/pass-gate";
import { Button } from "@/components/ui/button";
import { PreviewNote } from "@/components/ui/preview-note";
import { detectPlatform } from "@/lib/device";
import { registerPreviewOrder, syncOrderDetails } from "@/lib/operations/client";
import { getPassSnapshot, getServerPassSnapshot, subscribePass } from "@/lib/pass-store";

export function PassReady() {
  return (
    <PassGate need="pass">
      <PassReadyBody />
    </PassGate>
  );
}

function PassReadyBody() {
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const [copied, setCopied] = useState(false);
  const [platform] = useState(() => detectPlatform());
  useEffect(() => {
    if (!pass) return;
    void registerPreviewOrder(pass.email, pass.code).then(() => {
      if (!pass.deviceLabel) return;
      void syncOrderDetails({
        code: pass.code,
        deviceLabel: pass.deviceLabel ?? undefined,
        activatedAt: pass.activatedAt ?? undefined,
      });
    });
  }, [pass]);
  if (!pass) return null;
  const code = pass.code;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="wrap grid gap-8 py-10 lg:py-14">
      <FlowIntro
        backHref="/purchase"
        backLabel="Back"
        eyebrow="Your code"
        title="Your code is ready"
        lede={`Keep this for ${pass.email}. Activate it on the one device you want Santa to call. The date and time come after that.`}
      />
      <PreviewNote>
        This is not a paid pass. It lives in this browser until you discard it or clear site data. A real code is
        created on the server only after Stripe confirms payment.
      </PreviewNote>
      <div className="max-w-xl rounded-[1.8rem] bg-paper p-6 ring-1 ring-gold/50 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-pine">Activation code</p>
        <p className="mt-3 font-mono text-2xl tracking-[0.14em] text-ink sm:text-3xl">{pass.code}</p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button onClick={copy}>Copy code</Button>
          <p aria-live="polite" className="text-sm font-semibold text-pine">
            {copied ? "Copied." : "You can also select the code and copy it."}
          </p>
        </div>
      </div>
      <p className="max-w-2xl text-lg leading-8 text-ink-soft">
        Your activation code is good for one device. Before activating, decide which phone, tablet, or computer your
        child will use for the Santa conversation.
      </p>
      <Button href={platform === "desktop" ? "/activate" : "/install"} className="w-full sm:w-auto">
        {platform === "desktop" ? "Activate this device" : "Install the app"}
      </Button>
    </section>
  );
}
