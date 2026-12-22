"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ConfettiBurst } from "@/components/flow/confetti-burst";
import { JourneySteps } from "@/components/flow/journey-steps";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { PreviewNote } from "@/components/ui/preview-note";
import { detectPlatform, getDeviceSnapshot, getServerDeviceSnapshot, subscribeDevice, type Platform } from "@/lib/device";
import { syncOrderDetails } from "@/lib/operations/client";
import { activateOnDevice, getPassSnapshot, getServerPassSnapshot, subscribePass } from "@/lib/pass-store";

const activateUrl = "https://magicalhello.com/activate";
const stepLabel = "text-xs font-semibold uppercase tracking-[0.18em] text-red";

const choices = [
  { id: "phone", label: "Phone" },
  { id: "tablet", label: "Tablet" },
  { id: "computer", label: "Computer" },
] as const;

function DeviceIcon({ kind }: { kind: CallDevice }) {
  if (kind === "phone") {
    return (
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
        <rect x="7" y="2.5" width="10" height="19" rx="2.2" />
        <path d="M11 18.5h2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "tablet") {
    return (
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
        <rect x="3.5" y="4" width="17" height="16" rx="2.2" />
        <path d="M12 16.8v.2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <rect x="3" y="4" width="18" height="12" rx="1.8" />
      <path d="M8 20h8M12 16v4" strokeLinecap="round" />
    </svg>
  );
}

type CallDevice = (typeof choices)[number]["id"];

function hereMatches(choice: CallDevice, platform: Platform) {
  if (choice === "computer") return platform === "desktop";
  return platform === "ios" || platform === "android";
}

export function ActivateFlow() {
  const router = useRouter();
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const deviceSnapshot = useSyncExternalStore(subscribeDevice, getDeviceSnapshot, getServerDeviceSnapshot);
  const [deviceId, label = "this device"] = deviceSnapshot.split("|");
  const [typed, setTyped] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(false);
  const [choice, setChoice] = useState<CallDevice | null>(null);
  const [finishedRemote, setFinishedRemote] = useState(false);
  const [platform] = useState(() => detectPlatform());

  if (!deviceSnapshot || !deviceId) {
    return <p className="px-5 py-20 text-center text-ink-soft">Checking this device…</p>;
  }

  const onThisDevice = Boolean(pass && (!pass.deviceId || pass.deviceId === deviceId));
  const alreadyHere = Boolean(pass?.activatedAt && onThisDevice);
  const blocked = locked || Boolean(pass?.deviceId && pass.deviceId !== deviceId);
  const mobileChoice = choice === "phone" || choice === "tablet";
  const activateHere = Boolean(choice && hereMatches(choice, platform));
  const onDevice =
    choice === "phone" ? "the phone" : choice === "tablet" ? "the tablet" : "this computer";
  const yourDevice =
    choice === "phone" ? "your phone" : choice === "tablet" ? "your tablet" : "this computer";

  function pick(next: CallDevice) {
    setChoice(next);
    setAccepted(false);
    setFinishedRemote(false);
  }

  function activate() {
    if (!accepted) return;
    const result = activateOnDevice(deviceId, label);
    if (result === "other-device") {
      setLocked(true);
      return;
    }
    if (result === "ok") {
      const current = getPassSnapshot();
      if (current) {
        void syncOrderDetails({
          code: current.code,
          deviceLabel: label,
          activatedAt: current.activatedAt ?? new Date().toISOString(),
        });
      }
      router.push("/schedule");
    }
  }

  function finish(event: FormEvent) {
    event.preventDefault();
    if (!accepted || !choice) return;
    if (hereMatches(choice, platform)) {
      activate();
      return;
    }
    setFinishedRemote(true);
  }

  function lookup(event: FormEvent) {
    event.preventDefault();
    const code = typed.trim().toUpperCase();
    if (pass && pass.code === code) {
      setError("");
      return;
    }
    setError(
      "That code is not on this browser. Preview codes stay where they were created. After checkout is connected, Magical Hello checks codes on the server.",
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
        {pass ? (
          <p className="mx-auto mt-8 whitespace-nowrap font-mono text-[clamp(1.15rem,4.4vw,2.7rem)] font-semibold leading-none tracking-[0.1em] text-ink sm:tracking-[0.16em]">
            {pass.code}
          </p>
        ) : (
          <form onSubmit={lookup} className="mx-auto mt-8 grid max-w-md gap-4 text-left">
            <Field label="Activation code" error={error}>
              <TextInput
                value={typed}
                onChange={(event) => setTyped(event.target.value.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                placeholder="HELLO-XXXXX"
                className="font-mono tracking-[0.12em]"
              />
            </Field>
            <Button type="submit" className="w-full sm:w-auto">
              Check code
            </Button>
          </form>
        )}
      </div>

      <div className="rounded-[1.6rem] bg-paper p-6 shadow-[0_10px_30px_rgba(20,24,28,0.05)]">
        <h2 className="text-3xl">Now activate your device</h2>
        <p className={`${stepLabel} mt-6`}>Step 1</p>
        <h3 className="mt-2 text-2xl">What device are you activating it on?</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {choices.map((item) => {
            const selected = choice === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => pick(item.id)}
                className={`flex min-h-[7.5rem] flex-col items-center justify-center gap-2 rounded-2xl px-4 text-base font-semibold ring-2 ${
                  selected ? "bg-red text-cream ring-red" : "bg-cream text-ink ring-ink/10"
                }`}
              >
                <DeviceIcon kind={item.id} />
                {item.label}
              </button>
            );
          })}
        </div>

        {mobileChoice ? (
          <div className="step-pop mt-8 border-t border-gold/30 pt-6">
            <p className={stepLabel}>Step 2</p>
            <h3 className="mt-2 text-2xl">Since you want the call on {onDevice}</h3>
            <p className="mt-3 leading-7 text-ink-soft">
              Visit magicalhello.com/activate, or scan this code, and download the app on{" "}
              {choice === "phone" ? "that phone" : "that tablet"}. Enter the code above on the registration page.
            </p>
            <div className="mx-auto mt-5 w-full max-w-[16rem]">
              <QrCode value={activateUrl} label={`QR code for ${activateUrl}`} />
            </div>
          </div>
        ) : null}

        {choice === "computer" ? (
          <div className="step-pop mt-8 border-t border-gold/30 pt-6">
            <p className={stepLabel}>Step 2</p>
            <h3 className="mt-2 text-2xl">Since you want the call on this computer</h3>
            <p className="mt-3 leading-7 text-ink-soft">Stay on this page. Santa will call this computer.</p>
          </div>
        ) : null}

        {blocked ? (
          <div className="mt-8 border-t border-red/20 pt-6">
            <h3 className="text-2xl">Already activated</h3>
            <p className="mt-3 leading-7 text-ink-soft">
              This code is tied to {pass?.deviceLabel ?? "another device"}. It cannot be moved from here.
            </p>
          </div>
        ) : null}

        {choice && !blocked ? (
          <div className="step-pop mt-8 border-t border-gold/30 pt-6">
            <p className={stepLabel}>Step 3</p>
            {finishedRemote ? (
              <>
                <h3 className="mt-2 text-2xl">You can close this page</h3>
                <p className="mt-3 leading-7 text-ink-soft">
                  Choose the date and time on {yourDevice}. Santa will call {yourDevice}.
                </p>
              </>
            ) : activateHere && alreadyHere ? (
              <>
                <h3 className="mt-2 text-2xl">This device is activated</h3>
                <Button href="/schedule" className="mt-5 w-full sm:w-auto">
                  Choose a time
                </Button>
              </>
            ) : activateHere && pass && onThisDevice ? (
              <form className="mt-2 grid gap-4" onSubmit={finish}>
                <h3 className="text-2xl">Activate {onDevice}</h3>
                <label className="flex items-start gap-3 text-sm leading-6">
                  <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
                  <span>I am activating {onDevice}, and I will choose the date and time here.</span>
                </label>
                <Button type="submit" disabled={!accepted} className="w-full sm:w-auto">
                  Submit
                </Button>
              </form>
            ) : activateHere ? (
              <p className="mt-3 leading-7 text-ink-soft">Enter your code above before you activate this device.</p>
            ) : (
              <form className="mt-2 grid gap-4" onSubmit={finish}>
                <h3 className="text-2xl">Finish on this page</h3>
                <label className="flex items-start gap-3 text-sm leading-6">
                  <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
                  <span>I have installed the app on my device, and I have activated the code on that device.</span>
                </label>
                <Button type="submit" disabled={!accepted} className="w-full sm:w-auto">
                  Submit
                </Button>
              </form>
            )}
          </div>
        ) : null}
      </div>

      <PreviewNote>
        This preview saves the device choice in this browser. When the database is connected, Magical Hello’s servers
        enforce the same rule, and clearing site data will not release a paid pass. There is no customer reset.
      </PreviewNote>
    </section>
  );
}
