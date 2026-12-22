"use client";

import { useState } from "react";
import { QrCode } from "@/components/qr-code";
import { detectPlatform, type Platform } from "@/lib/device";

const steps: Record<Platform, { title: string; items: string[] }> = {
  ios: {
    title: "iPhone or iPad",
    items: [
      "Open Magical Hello in Safari.",
      "Tap Share, then Add to Home Screen.",
      "Open the new Magical Hello icon.",
      "Enter the activation code there, not in a separate browser tab.",
    ],
  },
  android: {
    title: "Android",
    items: [
      "Open Magical Hello in Chrome.",
      "Use the browser menu and choose Install app or Add to Home screen.",
      "Open the installed Magical Hello icon.",
      "Enter the activation code in that app.",
    ],
  },
  desktop: {
    title: "This computer",
    items: [
      "Scan the QR code with the phone or tablet your child will use.",
      "Add Magical Hello to that device’s home screen.",
      "Enter the code on that device before anyone activates it here.",
      "Activate on this computer only if this is the device your child will use.",
    ],
  },
};

export function InstallGuide() {
  const [{ platform, url }] = useState(() => ({
    platform: detectPlatform(),
    url: `${window.location.origin}/activate`,
  }));

  const order: Platform[] = platform
    ? [platform, ...(["ios", "android", "desktop"] as Platform[]).filter((item) => item !== platform)]
    : ["ios", "android", "desktop"];

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 lg:grid-cols-[16rem_1fr] lg:items-start">
        {url ? (
          <QrCode value={url} label="QR code that opens Magical Hello activation" />
        ) : (
          <div className="aspect-square rounded-[1.5rem] bg-paper ring-1 ring-gold/40" />
        )}
        <div>
          <h2 className="font-display text-3xl">Put it on the right device</h2>
          <p className="mt-3 leading-7 text-ink-soft">
            The code is entered on the phone, tablet, or computer your child will use for the conversation.
            Scanning the code opens activation. It does not activate by itself.
          </p>
          {url ? <p className="mt-3 break-all text-sm font-semibold text-pine">{url}</p> : null}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {order.map((item) => (
          <article key={item} className="rounded-[1.4rem] bg-paper p-4 ring-1 ring-ink/10">
            <h3 className="text-xl">
              {steps[item].title}
              {platform === item ? <span className="ml-2 text-sm font-semibold uppercase tracking-[0.12em] text-red">This device</span> : null}
            </h3>
            <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm leading-6 text-ink-soft">
              {steps[item].items.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </div>
  );
}
