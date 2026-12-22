"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { DailyCall } from "@daily-co/daily-js";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { PassGate } from "@/components/pass-gate";
import { Button } from "@/components/ui/button";
import { productConfig } from "@/lib/config";
import { santaFrame } from "@/lib/device";
import { formatDuration } from "@/lib/format";
import { readLicenseStatus } from "@/lib/operations/client";
import { getPassSnapshot, getServerPassSnapshot, subscribePass } from "@/lib/pass-store";

type MicState = "idle" | "ready" | "blocked" | "missing";
type Line = { text: string };

function subscribeFrame() {
  return () => {};
}

function serverFrame() {
  return "portrait" as const;
}

export function CallScreen() {
  return (
    <PassGate need="consent">
      <CallBody />
    </PassGate>
  );
}

function CallBody() {
  const pass = useSyncExternalStore(subscribePass, getPassSnapshot, getServerPassSnapshot);
  const router = useRouter();
  const [mic, setMic] = useState<MicState>("idle");
  const [answered, setAnswered] = useState(false);
  const [ended, setEnded] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [draft, setDraft] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [visitId, setVisitId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [santaLive, setSantaLive] = useState(false);
  const callRef = useRef<DailyCall | null>(null);
  const visitRef = useRef<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const stopTimer = useRef<number | null>(null);
  const joining = useRef(false);
  const code = pass?.code;
  const frame = useSyncExternalStore(subscribeFrame, santaFrame, serverFrame);
  const wide = frame === "wide";
  const santaPortrait = pass?.santa === "black" ? "/images/santa-black-v7.jpg" : "/images/santa.jpg";

  useEffect(() => {
    if (!code) return;
    let cancel = false;
    void readLicenseStatus(code).then((status) => {
      if (!cancel) setBlocked(status === "revoked" || status === "replaced");
    });
    return () => {
      cancel = true;
    };
  }, [code]);

  useEffect(() => {
    return () => {
      const call = callRef.current;
      callRef.current = null;
      if (!call) return;
      call.sendAppMessage({ event: "force-end" }, "*");
      void call.destroy();
    };
  }, []);

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const previous = meta?.getAttribute("content");
    meta?.setAttribute("content", "#0c241e");
    return () => {
      if (previous) meta?.setAttribute("content", previous);
    };
  }, []);

  async function finish(reason: string) {
    if (stopTimer.current) window.clearTimeout(stopTimer.current);
    stopTimer.current = null;
    const call = callRef.current;
    callRef.current = null;
    if (call) {
      call.sendAppMessage({ event: "force-end" }, "*");
      await call.leave().catch(() => undefined);
      await call.destroy().catch(() => undefined);
    }
    const id = visitRef.current;
    if (code && id) {
      await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "hangup", code, visitId: id, note: reason }),
      });
    }
    setEnded(true);
  }

  async function answer() {
    if (!code || joining.current) return;
    joining.current = true;
    setAnswered(true);
    setNote("Santa is joining from the North Pole.");
    const response = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "connect",
          code,
          frame: santaFrame(),
          santa: pass?.santa === "black" ? "black" : "classic",
        }),
    });
    const body = (await response.json()) as { visitId?: string; roomUrl?: string; token?: string; error?: string };
    if (!response.ok || !body.visitId || !body.roomUrl || !body.token) {
      setNote(body.error || "Santa could not join.");
      if (response.status === 409) setBlocked(true);
      setEnded(true);
      return;
    }
    visitRef.current = body.visitId;
    setVisitId(body.visitId);
    const Daily = (await import("@daily-co/daily-js")).default;
    const call = Daily.createCallObject();
    callRef.current = call;
    call.on("track-started", (event) => {
      if (!event.track || event.participant?.local) return;
      const stream = new MediaStream([event.track]);
      if (event.track.kind === "video" && videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play().catch(() => undefined);
        setSantaLive(true);
      }
      if (event.track.kind === "audio" && audioRef.current) {
        audioRef.current.srcObject = stream;
        void audioRef.current.play().catch(() => undefined);
      }
    });
    call.on("app-message", (event) => {
      const data = event?.data as { type?: string; error?: string; err_msg?: string } | undefined;
      if (data?.type === "bot_ready") setNote("");
      if (data?.type === "daily_error" || data?.type === "video_generation_error") {
        setNote(data.error || data.err_msg || "Santa hit a problem on the call.");
      }
      if (data?.type === "idle_timeout") void finish("The visit reached its idle limit.");
    });
    try {
      await call.join({ url: body.roomUrl, token: body.token, startVideoOff: true, startAudioOff: false });
    } catch {
      setNote("This device could not join Santa's room.");
      await finish("The device could not join the room.");
      return;
    }
    stopTimer.current = window.setTimeout(() => {
      void finish("The four minutes ended.");
    }, productConfig.session.durationSeconds * 1000);
  }

  async function sendText(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!code || text.length < 1 || text.startsWith("/")) return;
    const id = visitRef.current;
    if (!id) return;
    callRef.current?.sendAppMessage({ event: "chat-msg", message: text, name: "Child" }, "*");
    const response = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "line", code, visitId: id, text }),
    });
    if (!response.ok) {
      setNote("That message was not saved.");
      return;
    }
    setLines((current) => [...current, { text }]);
    setDraft("");
  }

  async function enableMic() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMic("missing");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMic("ready");
    } catch {
      setMic("blocked");
    }
  }

  return (
    <section className="flex h-dvh flex-col overflow-hidden bg-pine-deep px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] text-cream">
      <div className={`mx-auto flex w-full min-h-0 flex-1 flex-col ${wide && answered ? "max-w-5xl" : "max-w-lg"}`}>
        {blocked ? (
          <div className="grid flex-1 place-items-center text-center">
            <p className="text-2xl">This Santa Pass has been turned off.</p>
          </div>
        ) : !answered && !ended ? (
          <IncomingCall
            portrait={santaPortrait}
            onAnswer={() => void answer()}
            onDecline={() => router.push("/schedule")}
          />
        ) : (
          <>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-gold-soft">
            {ended ? "Call ended" : "On the call"}
          </p>
          <p className="text-sm text-cream/70">Parent controls</p>
        </div>
        <div
          className={`relative mx-auto mt-3 overflow-hidden rounded-[1.6rem] bg-pine ring-1 ring-gold/40 ${wide ? "aspect-video w-full" : "min-h-0 w-full flex-1"}`}
        >
          <Image
            src={santaPortrait}
            alt="Santa Claus, waiting for the live video"
            fill
            priority
            sizes={wide ? "(min-width: 1024px) 960px, 100vw" : "(min-width: 768px) 420px, 100vw"}
            className={`object-cover object-top ${santaLive ? "opacity-0" : ""}`}
          />
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className={`absolute inset-0 h-full w-full ${wide ? "object-contain" : "object-cover"}`}
          />
          <audio ref={audioRef} autoPlay />
        </div>
        <div className="mt-3 shrink-0 text-center">
          <h1 className="text-3xl sm:text-4xl">A hello from Santa</h1>
          <p className="mt-1 text-sm leading-6 text-cream/75">
            {formatDuration(productConfig.session.durationSeconds)}. Talk, or type if you would rather.
          </p>
        </div>
        {ended ? (
          <div className="mt-4 grid shrink-0 gap-3">
            <p className="text-center leading-7 text-cream/80">
              {note || "The call has ended."}
            </p>
            <Button href="/schedule" variant="light">
              Back to the appointment
            </Button>
          </div>
        ) : (
          <div className="mt-3 grid shrink-0 gap-3">
            {lines.length > 0 ? (
              <ul className="max-h-20 overflow-y-auto rounded-2xl bg-pine px-3 py-2 text-left text-sm leading-6" aria-live="polite">
                {lines.map((line, index) => (
                  <li key={`${line.text}-${index}`}>{line.text}</li>
                ))}
              </ul>
            ) : null}
            <form className="flex gap-2" onSubmit={(event) => void sendText(event)}>
              <label className="sr-only" htmlFor="santa-text">
                Type to Santa
              </label>
              <input
                id="santa-text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={280}
                placeholder="Type to Santa"
                className="min-w-0 flex-1 rounded-full bg-cream px-4 py-3 text-ink outline-none"
              />
              <Button type="submit" variant="light">
                Send
              </Button>
            </form>
            <Button onClick={() => void enableMic()} variant="light">
              {mic === "ready" ? "Microphone ready" : "Allow the microphone"}
            </Button>
            <p className="text-center text-sm leading-6 text-cream/70" aria-live="polite">
              {note}
              {!note && mic === "idle" && "Santa can hear this device once the microphone is allowed. You can also type."}
              {!note && mic === "ready" && "This device can hear your child."}
              {!note && mic === "blocked" && "Microphone permission was blocked. You can type instead, or allow the microphone in the browser settings."}
              {!note && mic === "missing" && "This browser cannot use a microphone. Typing still works."}
            </p>
            <button
              type="button"
              onClick={() => void finish("The family hung up.")}
              className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-red text-cream"
              aria-label="Hang up"
            >
              <PhoneIcon down />
            </button>
          </div>
        )}
          </>
        )}
      </div>
    </section>
  );
}

function IncomingCall({
  portrait,
  onAnswer,
  onDecline,
}: {
  portrait: string;
  onAnswer: () => void;
  onDecline: () => void;
}) {
  const [notesOpen, setNotesOpen] = useState(true);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col items-center justify-between py-6 text-center">
      {notesOpen ? (
        <div className="absolute inset-0 z-20 grid place-items-center bg-pine-deep/80 px-4" role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="call-notes-title"
            className="w-full max-w-sm rounded-[1.6rem] bg-cream px-5 py-6 text-left text-ink shadow-[0_24px_60px_rgba(8,14,22,0.35)]"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-red">Before Santa comes on</p>
            <h2 id="call-notes-title" className="mt-2 text-3xl">
              A few notes
            </h2>
            <ul className="mt-4 grid gap-3 text-base leading-7">
              <li>Please remember: no cursing and no violence.</li>
              <li>When Santa comes on, introduce yourself and your child&apos;s name.</li>
            </ul>
            <Button type="button" className="mt-6 w-full" onClick={() => setNotesOpen(false)}>
              Got it
            </Button>
          </div>
        </div>
      ) : null}
      <p className="text-sm font-semibold uppercase tracking-[0.22em] text-gold-soft">Incoming call</p>
      <div>
        <div className="relative mx-auto grid h-44 w-44 place-items-center">
          <span className="call-ring absolute inset-0 rounded-full border border-gold-soft/70" aria-hidden />
          <span className="call-ring absolute inset-0 rounded-full border border-cream/40 [animation-delay:600ms]" aria-hidden />
          <span className="relative h-36 w-36 overflow-hidden rounded-full ring-2 ring-gold-soft">
            <Image src={portrait} alt="Santa Claus" fill priority className="object-cover object-top" sizes="144px" />
          </span>
        </div>
        <h1 className="mt-6 text-4xl">Santa Claus</h1>
        <p className="mt-2 text-lg text-cream/80">Calling from the North Pole</p>
      </div>
      <div className="grid w-full max-w-xs grid-cols-2 gap-8">
        <button type="button" onClick={onDecline} className="grid justify-items-center gap-2 text-sm font-semibold">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-red">
            <PhoneIcon down />
          </span>
          Decline
        </button>
        <button type="button" onClick={onAnswer} className="grid justify-items-center gap-2 text-sm font-semibold">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-[#1f8a4c]">
            <PhoneIcon />
          </span>
          Answer
        </button>
      </div>
    </div>
  );
}

function PhoneIcon({ down = false }: { down?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-7 w-7 ${down ? "rotate-[135deg]" : ""}`} fill="currentColor" aria-hidden>
      <path d="M7.2 3.6c.4-.8 1.4-1.1 2.2-.7l1.8.9c.7.4 1 1.2.8 2l-.5 1.8a1.6 1.6 0 0 1-1.2 1.1l-1.2.3a12 12 0 0 0 6 6l.3-1.2a1.6 1.6 0 0 1 1.1-1.2l1.8-.5c.8-.2 1.6.1 2 .8l.9 1.8c.4.8.1 1.8-.7 2.2l-1.3.7c-.9.4-1.9.5-2.9.2A17.5 17.5 0 0 1 4.3 7.8c-.3-1-.2-2 .2-2.9l.7-1.3Z" />
    </svg>
  );
}
