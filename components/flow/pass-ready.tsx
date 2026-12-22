"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { FlowIntro } from "@/components/flow/flow-intro";
import { PassGate } from "@/components/pass-gate";
import { Button } from "@/components/ui/button";
import { detectPlatform } from "@/lib/device";
import { registerPreviewOrder, syncOrderDetails } from "@/lib/operations/client";
import { getPassSnapshot, getServerPassSnapshot, savePaidPass, subscribePass } from "@/lib/pass-store";
import type { SantaLook } from "@/lib/types";

export function PassReady() {
  const params = useSearchParams();
  const checkoutId = params.get("checkout");
  if (checkoutId) return <PaidReturn sessionId={checkoutId} />;
  return (
    <PassGate need="pass">
      <PassReadyBody />
    </PassGate>
  );
}

function PaidReturn({ sessionId }: { sessionId: string }) {
  const [message, setMessage] = useState("Confirming your payment…");

  useEffect(() => {
    let stopped = false;
    let tries = 0;

    async function check() {
      tries += 1;
      try {
        const response = await fetch(`/api/checkout/status?session_id=${encodeURIComponent(sessionId)}`);
        const body = (await response.json()) as {
          status?: string;
          error?: string;
          pass?: { code: string; email: string; parentName: string; location: string; santa: SantaLook };
        };
        if (stopped) return;
        if (body.status === "paid" && body.pass) {
          savePaidPass(body.pass);
          return;
        }
        if (body.status === "failed") {
          setMessage("This payment did not finish. You can return to payment and try again.");
          return;
        }
        if (body.error) {
          setMessage(body.error);
          return;
        }
        if (tries < 20) {
          window.setTimeout(() => void check(), 1500);
          return;
        }
        setMessage("Payment is still being confirmed. Keep this page open, or refresh in a moment.");
      } catch {
        if (!stopped) setMessage("Payment could not be confirmed yet. Refresh this page in a moment.");
      }
    }

    void check();
    return () => {
      stopped = true;
    };
  }, [sessionId]);

  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  if (pass && !pass.preview) {
    return (
      <PassGate need="pass">
        <PassReadyBody />
      </PassGate>
    );
  }

  return (
    <section className="wrap max-w-xl py-16">
      <h1 className="font-display text-4xl text-balance">Your Santa Pass</h1>
      <p className="mt-4 text-lg leading-8 text-ink-soft">{message}</p>
      <Button href="/pay" className="mt-6">
        Back to payment
      </Button>
    </section>
  );
}

function PassReadyBody() {
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const [copied, setCopied] = useState(false);
  const [platform] = useState(() => detectPlatform());
  useEffect(() => {
    if (!pass?.preview) return;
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
      {pass.preview ? (
        <p className="max-w-2xl text-base leading-7 text-ink-soft">
          This is a preview code from before payment was connected. A paid code is created only after Stripe confirms
          payment.
        </p>
      ) : null}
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
