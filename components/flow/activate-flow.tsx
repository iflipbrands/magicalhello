"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ConfettiBurst } from "@/components/flow/confetti-burst";
import { JourneySteps } from "@/components/flow/journey-steps";
import { Button } from "@/components/ui/button";
import { PreviewNote } from "@/components/ui/preview-note";
import { getPassSnapshot, getServerPassSnapshot, savePaidPass, subscribePass } from "@/lib/pass-store";
import type { SantaLook } from "@/lib/types";

export function ActivateFlow() {
  const params = useSearchParams();
  const checkoutId = params.get("checkout");
  if (checkoutId) return <PaidCheckoutReturn sessionId={checkoutId} />;
  return <ActivateBody />;
}

function PaidCheckoutReturn({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const [message, setMessage] = useState("Confirming your payment…");
  const [failed, setFailed] = useState(false);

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
          router.replace("/activate");
          return;
        }
        if (body.status === "failed") {
          setFailed(true);
          setMessage("This payment did not finish. You can return to payment and try again.");
          return;
        }
        if (body.error) {
          setFailed(true);
          setMessage(body.error);
          return;
        }
        if (tries < 20) {
          window.setTimeout(() => void check(), 1500);
          return;
        }
        setFailed(true);
        setMessage("Payment is still being confirmed. Keep this page open, or refresh in a moment.");
      } catch {
        if (!stopped) {
          setFailed(true);
          setMessage("Payment could not be confirmed yet. Refresh this page in a moment.");
        }
      }
    }

    void check();
    return () => {
      stopped = true;
    };
  }, [router, sessionId]);

  if (pass && !pass.preview) return <ActivateBody />;

  return (
    <section className="wrap grid max-w-3xl gap-6 py-10 lg:py-14">
      <JourneySteps current={3} />
      <div className="rounded-[1.8rem] border-2 border-dashed border-gold bg-[#fff8ec] px-6 py-10 text-center shadow-[0_18px_40px_rgba(166,132,61,0.16)]">
        <h1 className="text-4xl text-balance sm:text-5xl">Confirming your payment</h1>
        <p className="mx-auto mt-4 max-w-md text-lg leading-8 text-ink-soft">{message}</p>
        {failed ? (
          <Button href="/pay" className="mt-6">
            Back to payment
          </Button>
        ) : null}
      </div>
    </section>
  );
}

function ActivateBody() {
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);

  if (!pass) {
    return (
      <section className="wrap max-w-xl py-16">
        <h1 className="font-display text-4xl text-balance">Your code comes after payment</h1>
        <p className="mt-4 text-lg leading-8 text-ink-soft">
          After you pay, this page shows the secret code. Keep it. You will enter it on the call page.
        </p>
        <Button href="/purchase" className="mt-6">
          Start at step 1
        </Button>
      </section>
    );
  }

  return (
    <section className="wrap grid max-w-3xl gap-6 py-10 lg:py-14">
      <ConfettiBurst />
      <JourneySteps current={3} />
      <Link href="/pay" className="text-sm font-semibold text-pine">
        Back
      </Link>
      <div className="rounded-[1.8rem] border-2 border-dashed border-gold bg-[#fff8ec] px-6 py-10 text-center shadow-[0_18px_40px_rgba(166,132,61,0.16)]">
        <h1 className="text-4xl text-balance sm:text-5xl">Congratulations!</h1>
        <p className="mx-auto mt-4 max-w-md text-lg leading-8 text-ink-soft">
          You&apos;ve paid for your Magical Hello. Here&apos;s your code.
        </p>
        <p className="mx-auto mt-8 whitespace-nowrap font-mono text-[clamp(1.15rem,4.4vw,2.7rem)] font-semibold leading-none tracking-[0.1em] text-ink sm:tracking-[0.16em]">
          {pass.code}
        </p>
      </div>
      <div className="rounded-[1.6rem] bg-paper p-6 shadow-[0_10px_30px_rgba(20,24,28,0.05)]">
        <h2 className="text-3xl">Keep this code secret</h2>
        <p className="mt-3 leading-7 text-ink-soft">
          Please do not share {pass.code} with anyone. You will enter it in the waiting room when it is time. Next, choose
          the date and time. Five minutes before the visit, open the waiting room on a phone, tablet, or computer.
        </p>
        <Button href="/schedule" className="mt-5 w-full sm:w-auto">
          Choose a time
        </Button>
      </div>
      <PreviewNote>
        The confirmation email is not connected yet, so this page is where the code appears. Keep the code private.
      </PreviewNote>
    </section>
  );
}
