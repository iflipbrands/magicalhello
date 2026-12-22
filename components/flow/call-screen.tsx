"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import type { DailyCall } from "@daily-co/daily-js";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CallFeedback } from "@/components/flow/call-feedback";
import { productConfig } from "@/lib/config";
import { getPhoneFrameSnapshot, getServerPhoneFrameSnapshot, subscribePhoneFrame } from "@/lib/device";
import { readLicenseStatus } from "@/lib/operations/client";
import type { SantaLook } from "@/lib/types";

type MicState = "idle" | "ready" | "blocked" | "missing";
type Line = { text: string };

export function CallScreen() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/waiting");
  }, [router]);

  return (
    <section className="grid min-h-dvh place-items-center bg-pine-deep px-5 text-center text-cream">
      <p>Opening the waiting room…</p>
    </section>
  );
}

export function SantaCall({
  code,
  santa,
  onLeave,
}: {
  code: string;
  santa: SantaLook;
  onLeave: () => void;
}) {
  return <CallBody code={code} santa={santa} onLeave={onLeave} />;
}

function CallBody({
  code,
  santa,
  onLeave,
}: {
  code: string;
  santa: SantaLook;
  onLeave: () => void;
}) {
  const [mic, setMic] = useState<MicState>("idle");
  const [answered, setAnswered] = useState(false);
  const [ended, setEnded] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [draft, setDraft] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [visitId, setVisitId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [santaLive, setSantaLive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(productConfig.session.durationSeconds);
  const callRef = useRef<DailyCall | null>(null);
  const visitRef = useRef<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const stopTimer = useRef<number | null>(null);
  const joining = useRef(false);
  const framed = useSyncExternalStore(subscribePhoneFrame, getPhoneFrameSnapshot, getServerPhoneFrameSnapshot);
  const santaPortrait = santa === "black" ? "/images/santa-black-v7.jpg" : "/images/santa.jpg";

  useEffect(() => {
    if (!code) return;
    let cancel = false;
    void readLicenseStatus(code).then((status) => {
      if (!cancel) setBlocked(status === "revoked" || status === "replaced" || status === "used");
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
    if (visitRef.current) setFeedbackOpen(true);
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
          santa,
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
    setSecondsLeft(productConfig.session.durationSeconds);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMic("missing");
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        setMic("ready");
      } catch {
        setMic("blocked");
      }
    }
    stopTimer.current = window.setTimeout(() => {
      void finish("The four minutes ended.");
    }, productConfig.session.durationSeconds * 1000);
  }

  useEffect(() => {
    if (!answered || ended) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [answered, ended]);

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

  if (ended) {
    return (
      <section className="relative isolate grid h-dvh place-items-center overflow-hidden bg-pine-deep px-5 pb-16 text-center text-cream">
        <CallSnow />
        {feedbackOpen ? <CallFeedback code={code} visitId={visitId} onDone={() => setFeedbackOpen(false)} /> : null}
        <div className="relative z-10 max-w-md">
          <p className="font-display text-xl text-cream sm:text-2xl">Magical Hello</p>
          <h1 className="mt-5 font-display text-4xl text-balance sm:text-5xl">The call has ended</h1>
          <p className="mt-4 text-lg leading-8 text-cream/85">Thank you so much for using Magical Hello.</p>
          <p className="mt-2 text-lg leading-8 text-cream/85">Santa wishes you a Merry Christmas.</p>
          <p className="mt-2 text-lg leading-8 text-gold-soft">We hope to see you next holiday.</p>
          <a href="/call-problem" className="mt-8 inline-block text-sm font-semibold text-gold-soft underline">
            Did you have a problem with your call?
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className={`relative isolate flex h-dvh flex-col overflow-hidden bg-pine-deep text-cream ${framed ? "px-4 py-4" : answered ? "p-0" : "px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(5.5rem,env(safe-area-inset-bottom))]"}`}>
      <CallSnow />
      <PhoneStage framed={framed} ringing={!answered && !blocked} live={answered}>
        {blocked ? (
          <div className="grid flex-1 place-items-center text-center">
            <p className="text-2xl">This code can no longer start a call.</p>
            <a href="/call-problem" className="mt-4 text-sm font-semibold text-gold-soft underline">
              Did you have a problem with your call?
            </a>
          </div>
        ) : !answered ? (
          <IncomingCall
            portrait={santaPortrait}
            onAnswer={() => void answer()}
            onDecline={onLeave}
          />
        ) : (
          <div className="relative min-h-0 flex-1 overflow-hidden bg-pine">
            <Image
              src={santaPortrait}
              alt="Santa Claus, waiting for the live video"
              fill
              priority
              sizes="(min-width: 768px) 420px, 100vw"
              className={`object-cover object-top ${santaLive ? "opacity-0" : ""}`}
            />
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="absolute inset-0 h-full w-full object-cover"
            />
            <audio ref={audioRef} autoPlay />
            <CallStatic />
            <div className={`pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/55 to-transparent px-3 pb-8 ${framed ? "pt-8" : "pt-[max(0.75rem,env(safe-area-inset-top))]"}`}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-soft">On the call</p>
                <p className="font-display text-xl tabular-nums text-cream">{formatCallClock(secondsLeft)}</p>
              </div>
            </div>
            <div className={`absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/70 via-black/35 to-transparent px-3 pt-10 ${framed ? "pb-7" : "pb-[max(5.5rem,env(safe-area-inset-bottom))]"}`}>
              {lines.length > 0 ? (
                <ul className="mb-2 max-h-16 overflow-y-auto rounded-lg bg-black/55 px-3 py-1.5 text-left text-sm leading-5 text-white" aria-live="polite">
                  {lines.map((line, index) => (
                    <li key={`${line.text}-${index}`}>{line.text}</li>
                  ))}
                </ul>
              ) : null}
              <form className="flex items-center gap-2" onSubmit={(event) => void sendText(event)}>
                <label className="sr-only" htmlFor="santa-text">
                  Type a message if you want
                </label>
                <input
                  id="santa-text"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  maxLength={280}
                  placeholder="Type a message if you want"
                  className="h-10 min-w-0 flex-1 rounded-lg bg-black px-3 text-sm text-white outline-none placeholder:text-white/55"
                />
                <button
                  type="submit"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-red text-cream"
                  aria-label="Send message"
                >
                  <SendIcon />
                </button>
              </form>
              {note || mic === "blocked" || mic === "missing" ? (
                <p className="mt-2 text-center text-xs leading-5 text-cream/80" aria-live="polite">
                  {note}
                  {!note && mic === "blocked" && "Microphone permission was blocked. You can type instead, or allow the microphone in the browser settings."}
                  {!note && mic === "missing" && "This browser cannot use a microphone. Typing still works."}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => void finish("The family hung up.")}
                className="mx-auto mt-3 grid h-14 w-14 place-items-center rounded-full bg-red text-cream"
                aria-label="Hang up"
              >
                <PhoneIcon down />
              </button>
            </div>
          </div>
        )}
      </PhoneStage>
    </section>
  );
}

function PhoneStage({
  framed,
  ringing,
  live,
  children,
}: {
  framed: boolean;
  ringing: boolean;
  live: boolean;
  children: ReactNode;
}) {
  const vibrate = ringing ? "phone-vibrate" : "";

  if (!framed) {
    return (
      <div className={`relative z-10 mx-auto flex w-full min-h-0 flex-1 flex-col ${live ? "" : "max-w-lg"} ${vibrate}`}>
        {children}
      </div>
    );
  }

  return (
    <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center">
      <div className={`relative flex h-[min(92dvh,54rem)] w-[min(24.5rem,calc(min(92dvh,54rem)*0.48))] flex-col rounded-[2.75rem] bg-[#141416] p-[11px] shadow-[0_28px_70px_rgba(0,0,0,0.5)] ring-1 ring-white/20 ${vibrate}`}>
        <span className="pointer-events-none absolute left-1/2 top-[18px] z-20 h-[22px] w-[92px] -translate-x-1/2 rounded-full bg-black" aria-hidden />
        <div className={`relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[2.15rem] bg-pine-deep ${live ? "" : "px-4 pb-6 pt-8"}`}>
          {children}
        </div>
        <span className="pointer-events-none absolute bottom-4 left-1/2 z-20 h-1 w-24 -translate-x-1/2 rounded-full bg-white/40" aria-hidden />
      </div>
    </div>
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
  useCallRing(true);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col items-center justify-between py-6 text-center">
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
        <p className="mt-3 text-xl text-cream">Calling from the North Pole</p>
        <p className="mt-2 text-sm italic leading-6 text-gold-soft">Answer the call and introduce yourself</p>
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

function useCallRing(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const audio = new Audio("/audio/incoming-ring.mp3");
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0.9;
    audio.setAttribute("playsinline", "true");
    audio.setAttribute("aria-hidden", "true");
    audio.style.display = "none";
    document.body.appendChild(audio);
    let stopped = false;

    const start = () => {
      if (stopped) return;
      void audio.play().catch(() => undefined);
    };

    start();
    const unlock = () => start();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);

    return () => {
      stopped = true;
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio.remove();
    };
  }, [active]);
}

function CallStatic() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const reduced =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.motion === "still";
    let frame = 0;
    canvas.width = 140;
    canvas.height = 248;

    const draw = () => {
      const image = context.createImageData(canvas.width, canvas.height);
      for (let i = 0; i < image.data.length; i += 4) {
        const shade = Math.random() * 255;
        image.data[i] = shade;
        image.data[i + 1] = shade;
        image.data[i + 2] = shade;
        image.data[i + 3] = 90 + Math.random() * 110;
      }
      context.putImageData(image, 0, 0);
      if (!reduced) frame = window.requestAnimationFrame(draw);
    };

    draw();
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="call-static pointer-events-none absolute inset-0 z-[5] h-full w-full"
        aria-hidden
      />
      <div className="call-scanlines pointer-events-none absolute inset-0 z-[5]" aria-hidden />
    </>
  );
}

function CallSnow() {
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

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0" aria-hidden />;
}

function formatCallClock(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M3.4 20.6 21 12 3.4 3.4 3 10.2 15 12 3 13.8z" />
    </svg>
  );
}

function PhoneIcon({ down = false }: { down?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-7 w-7 ${down ? "rotate-[135deg]" : ""}`} fill="currentColor" aria-hidden>
      <path d="M7.2 3.6c.4-.8 1.4-1.1 2.2-.7l1.8.9c.7.4 1 1.2.8 2l-.5 1.8a1.6 1.6 0 0 1-1.2 1.1l-1.2.3a12 12 0 0 0 6 6l.3-1.2a1.6 1.6 0 0 1 1.1-1.2l1.8-.5c.8-.2 1.6.1 2 .8l.9 1.8c.4.8.1 1.8-.7 2.2l-1.3.7c-.9.4-1.9.5-2.9.2A17.5 17.5 0 0 1 4.3 7.8c-.3-1-.2-2 .2-2.9l.7-1.3Z" />
    </svg>
  );
}
