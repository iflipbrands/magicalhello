"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { SantaCall } from "@/components/flow/call-screen";
import { SchedulePicker } from "@/components/schedule-picker";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { formatAppointment } from "@/lib/format";
import {
  getPassSnapshot,
  getServerPassSnapshot,
  saveAppointment,
  saveConsent,
  restorePass,
  savePaidPass,
  subscribePass,
} from "@/lib/pass-store";
import type { SantaLook, TimeSlot } from "@/lib/types";

type LineStatus = {
  roomsBusy: number;
  roomsOpen: number;
  peopleAhead: number;
  inLine: boolean;
  waitSeconds: number;
  waitMinutes: number;
  yourTurn: boolean;
};

export function WaitingRoom() {
  const params = useSearchParams();
  const checkoutId = params.get("checkout");
  if (checkoutId) return <PaidWaitingReturn sessionId={checkoutId} />;
  return <WaitingGate />;
}

function PaidWaitingReturn({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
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
          router.replace("/waiting");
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
  }, [router, sessionId]);

  if (pass && !pass.preview) return <WaitingGate />;

  return (
    <WaitingScene>
      <h1 className="font-display text-4xl text-cream sm:text-5xl">Confirming your payment</h1>
      <p className="mt-4 text-lg leading-8 text-cream/80">{message}</p>
    </WaitingScene>
  );
}

const rules = [
  {
    id: "parent",
    title: "Parent must stay with child",
    detail:
      "This visit is AI-powered, and adult supervision is required. A parent nearby also helps the conversation flow. Magical Hello is not responsible for a conversation with your child if you leave them unsupervised.",
  },
  {
    id: "language",
    title: "No cursing or talking about violence",
    detail:
      "Santa is trained not to curse or talk about violent or illegal acts. We ask that you refrain from such language and content.",
  },
  {
    id: "connection",
    title: "Please use device with best connection",
    detail:
      "The North Pole connection is sometimes glitchy. Use the device that has the strongest connection.",
  },
] as const;

function WaitingGate() {
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const [entered, setEntered] = useState(false);
  const [calling, setCalling] = useState(false);

  if (calling && pass?.santa) {
    return <SantaCall code={pass.code} santa={pass.santa} onLeave={() => setCalling(false)} />;
  }

  if (!pass || (!entered && !pass.code)) {
    return <EnterWaitingPopup passCode={pass?.code ?? ""} onEntered={() => setEntered(true)} />;
  }
  return <WaitingBody onJoin={() => setCalling(true)} />;
}

function WaitingBody({ onJoin }: { onJoin: () => void }) {
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const [checked, setChecked] = useState({
    parent: Boolean(pass?.consentAt),
    language: Boolean(pass?.consentAt),
    connection: Boolean(pass?.consentAt),
  });
  const [line, setLine] = useState<LineStatus | null>(null);
  const [waitLeft, setWaitLeft] = useState<number | null>(null);
  const [waitStart, setWaitStart] = useState(0);
  const [scheduling, setScheduling] = useState(false);
  const [openRule, setOpenRule] = useState<(typeof rules)[number] | null>(null);
  const [error, setError] = useState("");
  const allChecked = checked.parent && checked.language && checked.connection;

  useEffect(() => {
    if (!pass?.consentAt) return;
    setChecked({ parent: true, language: true, connection: true });
  }, [pass?.consentAt]);

  useEffect(() => {
    if (!pass?.code || pass.appointment) return;
    let stopped = false;

    async function beat(action: "join" | "status") {
      const response = await fetch("/api/waiting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: pass?.code, action }),
      });
      const body = (await response.json()) as LineStatus & { error?: string };
      if (stopped) return;
      if (!response.ok) {
        setError(body.error || "The waiting room could not be opened.");
        return;
      }
      setError("");
      setLine(body);
      setWaitLeft(body.waitSeconds);
      setWaitStart((current) => Math.max(current, body.waitSeconds, 1));
    }

    void beat("join");
    const timer = window.setInterval(() => void beat("status"), 4000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [pass?.appointment, pass?.code, pass?.consentAt]);

  useEffect(() => {
    if (waitLeft === null || waitLeft <= 0) return;
    const timer = window.setInterval(() => {
      setWaitLeft((current) => (current === null ? current : Math.max(0, current - 1)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [waitLeft]);

  async function confirmParent() {
    if (!pass || !allChecked) return false;
    saveConsent();
    const response = await fetch("/api/waiting", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: pass.code, action: "consent" }),
    });
    if (!response.ok) {
      setError("The parent confirmation could not be saved.");
      return false;
    }
    return true;
  }

  async function joinToTalk() {
    if (!pass || !allChecked || !santaReady) return;
    const saved = pass.consentAt ? true : await confirmParent();
    if (!saved) return;
    onJoin();
  }

  async function confirmSlot(slot: TimeSlot, timeZone: string) {
    if (!pass) return;
    const appointment = saveAppointment({
      startUtc: slot.startUtc,
      endUtc: slot.endUtc,
      timezone: timeZone,
    });
    if (!appointment) return;
    const response = await fetch("/api/call/appointment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: pass.code,
        startUtc: appointment.startUtc,
        endUtc: appointment.endUtc,
        timezone: appointment.timezone,
      }),
    });
    if (!response.ok) {
      setError("That time could not be saved.");
      return;
    }
    setScheduling(false);
  }

  if (!pass) return <EnterWaitingPopup passCode="" onEntered={() => undefined} />;

  const santaReady = Boolean(line && (line.yourTurn || waitLeft === 0));
  const canJoin = Boolean(santaReady && allChecked);
  const waitProgress =
    waitLeft === null ? 12 : santaReady ? 100 : Math.max(8, Math.round(((waitStart - waitLeft) / Math.max(waitStart, 1)) * 100));

  return (
    <WaitingScene>
      {pass.appointment ? (
        <>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-soft">Waiting for Santa</p>
          <h1 className="mt-2 font-display text-4xl text-balance text-cream sm:text-5xl">Your call is scheduled</h1>
          <p className="mt-3 text-xl text-cream">{formatAppointment(pass.appointment.startUtc, pass.appointment.timezone)}</p>
        </>
      ) : !line ? (
        <>
          <h1 className="font-display text-4xl text-balance text-cream sm:text-5xl">Checking the line</h1>
        </>
      ) : santaReady ? (
        <h1 className="font-display text-4xl text-balance text-cream sm:text-6xl">Santa is ready!</h1>
      ) : (
        <>
          <h1 className="font-display text-4xl text-balance text-cream sm:text-5xl">You are in line for Santa</h1>
          <p className="mt-3 font-display text-5xl tabular-nums text-cream sm:text-6xl">
            {waitLeft !== null ? formatClock(waitLeft) : "3:59"}
          </p>
          <div className="mx-auto mt-3 h-3 max-w-md overflow-hidden rounded-full bg-cream/20" aria-hidden>
            <div
              className={`wait-line h-full rounded-full ${waitLeft === null ? "animate-pulse" : ""}`}
              style={{ width: `${waitProgress}%` }}
            />
          </div>
        </>
      )}

      <div className="mt-5 flex justify-center">
        <div className="rounded-2xl border-2 border-dotted border-white px-5 py-2.5">
          <p className="font-mono text-[clamp(1.2rem,4vw,2rem)] font-semibold tracking-[0.14em] text-cream">{pass.code}</p>
        </div>
      </div>
      <div className="mx-auto mt-5 max-w-lg rounded-[1.6rem] bg-cream px-4 py-5 text-left text-ink sm:px-5 sm:py-6">
        <h2 className="flex items-baseline gap-x-2 text-[1.35rem] sm:text-2xl">
          <span>Important rules</span>
          <span className="text-xs font-normal tracking-normal text-ink-soft sm:text-sm">(please agree to these rules)</span>
        </h2>
        <ul className="mt-4 grid gap-3.5">
          {rules.map((rule) => (
            <li key={rule.id} className="flex items-center gap-2 py-0.5">
              <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold leading-5 sm:text-base">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-red"
                  checked={checked[rule.id]}
                  onChange={(event) => setChecked((current) => ({ ...current, [rule.id]: event.target.checked }))}
                />
                <span>{rule.title}</span>
              </label>
              <button
                type="button"
                className="shrink-0 text-xs font-semibold text-red"
                onClick={() => setOpenRule(rule)}
              >
                details
              </button>
            </li>
          ))}
        </ul>
      </div>

      {pass.appointment ? (
        <div className="mx-auto mt-5 max-w-lg">
          <p className="text-sm leading-6 text-cream/80">
            Five minutes before that time, open the call page and enter this code.
          </p>
          {allChecked ? (
            <Button variant="light" className="mt-4" onClick={onJoin}>
              Join to talk to Santa
            </Button>
          ) : (
            <p className="mt-4 text-sm leading-6 text-cream/75">Please agree to the three important rules to open the call page.</p>
          )}
        </div>
      ) : (
        <div className="mx-auto mt-5 max-w-lg">
          {!santaReady ? (
            <p className="mb-3 text-sm leading-6 text-cream/75">Stay on this page to keep your place in line.</p>
          ) : null}
          <div className="flex flex-col items-center">
            <Button className="min-w-[16rem]" disabled={!canJoin} onClick={() => void joinToTalk()}>
              Join to talk to Santa
            </Button>
            <button
              type="button"
              className="mt-3 text-sm font-semibold text-cream/80 underline decoration-cream/40 underline-offset-4"
              onClick={() => setScheduling(true)}
            >
              Can&apos;t talk right now? Schedule your call
            </button>
          </div>
        </div>
      )}

      {error ? <p className="mt-5 text-sm leading-6 text-gold-soft">{error}</p> : null}

      {openRule ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-pine-deep/80 px-4" role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rule-title"
            className="w-full max-w-sm rounded-[1.6rem] bg-cream px-5 py-6 text-left text-ink shadow-[0_24px_60px_rgba(8,14,22,0.35)]"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red">Important rule</p>
            <h2 id="rule-title" className="mt-2 text-3xl">
              {openRule.title}
            </h2>
            <p className="mt-4 leading-7 text-ink-soft">{openRule.detail}</p>
            <Button type="button" className="mt-6 w-full" onClick={() => setOpenRule(null)}>
              Got it
            </Button>
          </div>
        </div>
      ) : null}

      {scheduling ? (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-pine-deep/80 px-4 py-8">
          <div className="mx-auto max-w-3xl rounded-[1.8rem] bg-cream p-5 text-ink shadow-[0_24px_60px_rgba(8,14,22,0.35)] sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red">Schedule your call</p>
                <h2 className="mt-2 text-3xl">Choose a date and time</h2>
              </div>
              <button type="button" className="text-sm font-semibold text-pine" onClick={() => setScheduling(false)}>
                Back to the line
              </button>
            </div>
            <div className="mt-6">
              <SchedulePicker mode="book" purchasedAt={pass.createdAt} onConfirm={(slot, timeZone) => void confirmSlot(slot, timeZone)} />
            </div>
          </div>
        </div>
      ) : null}
    </WaitingScene>
  );
}

function formatClock(seconds: number) {
  const shown = Math.min(Math.max(seconds, 0), 239);
  const minutes = Math.floor(shown / 60);
  const rest = shown % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}

function EnterWaitingPopup({ passCode, onEntered }: { passCode: string; onEntered: () => void }) {
  const [code, setCode] = useState(passCode);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (passCode && !code) setCode(passCode);
  }, [code, passCode]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const nextCode = code.trim().toUpperCase();
    if (!nextCode) {
      setError("Enter your secret code.");
      return;
    }
    setChecking(true);
    setError("");
    try {
      const response = await fetch("/api/call/ready", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: nextCode }),
      });
      const body = (await response.json()) as {
        error?: string;
        santa?: SantaLook;
        parentName?: string;
        location?: string;
        consentAt?: string | null;
        appointmentStartUtc?: string | null;
        appointmentEndUtc?: string | null;
        appointmentTimezone?: string | null;
      };
      if (!response.ok || !body.santa) {
        setError(body.error || "That code was not found.");
        return;
      }
      const current = getPassSnapshot();
      if (!current || current.code !== nextCode) {
        restorePass({
          code: nextCode,
          santa: body.santa,
          parentName: body.parentName ?? "",
          location: body.location ?? "",
          consentAt: body.consentAt ?? null,
          appointmentStartUtc: body.appointmentStartUtc ?? null,
          appointmentEndUtc: body.appointmentEndUtc ?? null,
          appointmentTimezone: body.appointmentTimezone ?? null,
        });
      }
      onEntered();
    } catch {
      setError("The waiting room could not check that code. Try again.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <WaitingScene>
      <div className="fixed inset-0 z-40 grid place-items-center bg-pine-deep/80 px-4" role="presentation">
        <form
          onSubmit={(event) => void submit(event)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="enter-waiting-title"
          className="w-full max-w-sm rounded-[1.6rem] bg-cream px-5 py-6 text-left text-ink shadow-[0_24px_60px_rgba(8,14,22,0.35)]"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red">Waiting room</p>
          <h1 id="enter-waiting-title" className="mt-2 text-3xl">
            Enter the waiting room
          </h1>
          <div className="mt-5 grid gap-4">
            <Field label="Secret code" error={error}>
              <TextInput
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                placeholder="HELLO-XXXXX"
                className="font-mono tracking-[0.12em]"
              />
            </Field>
            <Button type="submit" className="w-full" disabled={checking}>
              {checking ? "Checking the code…" : "Enter waiting room"}
            </Button>
          </div>
        </form>
      </div>
    </WaitingScene>
  );
}

function WaitingScene({ children }: { children: ReactNode }) {
  return (
    <section className="relative isolate h-dvh overflow-hidden bg-pine-deep px-5 pb-5 pt-10 text-center text-cream sm:pb-6 sm:pt-12">
      <Image
        src="/graphics/pine-forest.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[70%_center] opacity-25"
      />
      <div className="absolute inset-0 bg-pine-deep/70" />
      <WaitingSnow />
      <div className="relative z-10 mx-auto flex h-full max-w-3xl flex-col justify-center pb-20 pt-4 sm:pt-6">
        <p className="font-display text-xl text-cream sm:text-2xl">Magical Hello</p>
        <div className="mt-3 sm:mt-4">{children}</div>
      </div>
      <div className="snow-bank pointer-events-none absolute inset-x-0 bottom-0 z-20 h-20 sm:h-24" aria-hidden>
        <svg viewBox="0 0 1440 160" className="h-full w-full" preserveAspectRatio="none">
          <path
            fill="#f7fbff"
            d="M0 78c80 28 150 18 230 8 92-12 140 22 230 18 78-4 120-34 210-28 86 6 128 36 214 30 78-6 126-34 206-24 70 8 118 28 170 18 48-10 90-28 180-8v68H0Z"
          />
          <path
            fill="#ffffff"
            d="M0 108c90 18 160 8 250 2 96-6 150 20 246 16 84-4 130-22 220-16 78 6 124 24 206 18 86-6 140-24 226-14 78 8 140 22 292 8v38H0Z"
          />
        </svg>
      </div>
    </section>
  );
}

function WaitingSnow() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let width = 0;
    let height = 0;
    let frame = 0;
    const flakes = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 1.2 + Math.random() * 2.6,
      speed: 0.4 + Math.random() * 1.1,
    }));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#fffefb";
      for (const flake of flakes) {
        flake.y += flake.speed / height;
        if (flake.y > 1) flake.y = 0;
        context.globalAlpha = 0.75;
        context.beginPath();
        context.arc(flake.x * width, flake.y * height, flake.size, 0, Math.PI * 2);
        context.fill();
      }
      frame = requestAnimationFrame(draw);
    };

    resize();
    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-10" aria-hidden />;
}
