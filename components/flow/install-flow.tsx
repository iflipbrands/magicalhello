"use client";

import { useState } from "react";
import { FlowIntro } from "@/components/flow/flow-intro";
import { JourneySteps } from "@/components/flow/journey-steps";
import { InstallGuide } from "@/components/install-guide";
import { PassGate } from "@/components/pass-gate";
import { Button } from "@/components/ui/button";
import { detectPlatform } from "@/lib/device";

export function InstallFlow() {
  return (
    <PassGate need="pass">
      <InstallBody />
    </PassGate>
  );
}

function InstallBody() {
  const [platform] = useState(() => detectPlatform());

  return (
    <section className="wrap max-w-3xl py-8 sm:py-14">
      <JourneySteps current={3} />
      <FlowIntro
        backHref="/activate"
        backLabel="Back"
        title={platform === "desktop" ? "Put the call on a phone" : "Add Magical Hello to this phone"}
        lede="Install the app on the phone you want Santa to call, then activate on that phone. The call comes to the device you activate, and it does not move later."
      />
      <div className="mt-8">
        <InstallGuide />
      </div>
      <Button href="/activate" className="mt-8 w-full sm:w-auto">
        I installed it. Activate
      </Button>
    </section>
  );
}
