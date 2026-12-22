"use client";

import { FlowIntro } from "@/components/flow/flow-intro";
import { Button } from "@/components/ui/button";

export function WaitingRoom() {
  return (
    <section className="wrap max-w-3xl py-10 lg:py-14">
      <FlowIntro
        backHref="/hello"
        backLabel="Back"
        eyebrow="By appointment"
        title="Santa visits are scheduled"
        lede="There is no waiting room and no walk-up line. Choose an open time, then open Magical Hello when that visit is approaching."
      />
      <Button href="/schedule" className="mt-8">
        Schedule a visit
      </Button>
    </section>
  );
}
