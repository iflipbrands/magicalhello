import Image from "next/image";
import type { ReactNode } from "react";
import { JourneySteps, type JourneyStep } from "@/components/flow/journey-steps";

export function CheckoutStage({
  children,
  wide = false,
  step,
}: {
  children: ReactNode;
  wide?: boolean;
  step?: JourneyStep;
}) {
  return (
    <section className="relative min-h-[calc(100dvh-7.5rem)] overflow-hidden">
      <Image src="/graphics/christmas-tree.jpg" alt="" fill priority sizes="100vw" className="object-cover object-[center_40%]" />
      <div className="absolute inset-0 bg-[#0e1c29]/40" aria-hidden />
      <div
        className={`relative mx-auto flex justify-center py-8 sm:py-12 ${step || wide ? "w-[min(48rem,calc(100%-1.5rem))]" : "w-[min(34rem,calc(100%-1.5rem))]"}`}
      >
        <div className="w-full rounded-3xl bg-cream px-5 py-7 text-ink shadow-[0_28px_70px_rgba(8,14,22,0.35)] sm:px-8 sm:py-9">
          {step ? (
            <div className="mb-6">
              <JourneySteps current={step} />
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </section>
  );
}
