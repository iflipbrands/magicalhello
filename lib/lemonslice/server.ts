/**
 * LemonSlice Hosted Pipeline. Server only.
 * Docs checked December 16, 2026:
 * - Auth: X-API-Key header. Key from the LemonSlice developers page.
 * - Create: POST https://lemonslice.com/api/liveai/rooms { agent_id }
 * - Read: GET https://lemonslice.com/api/liveai/rooms/{session_id}
 * - Stop: POST https://lemonslice.com/api/liveai/sessions/{session_id}/control { event: "terminate" }
 * - Audio and video: join the returned Daily room with room_url and token.
 * Do not call this until the Starter plan and credentials are approved.
 * A visit is completed only when session_status is COMPLETED.
 * The completed cost field is provider credits, not dollars.
 */

const ROOMS_URL = "https://lemonslice.com/api/liveai/rooms";

export type HostedSessionStatus = "QUEUED" | "ACTIVE" | "COMPLETED" | "TIMED_OUT" | "FAILED";

export type HostedRoom = {
  roomUrl: string;
  token: string;
  imageUrl: string;
  sessionId: string;
};

export type HostedSession = {
  sessionStatus: HostedSessionStatus;
  /** Present only when LemonSlice reports COMPLETED. Credits, not dollars. */
  credits: number | null;
  endedReason: string | null;
};

export type SantaFrame = "portrait" | "wide";
export type SantaLook = "classic" | "black";

export function lemonSliceConfigured() {
  return Boolean(process.env.LEMONSLICE_API_KEY && process.env.LEMONSLICE_AGENT_ID);
}

/** Static env reads so Next includes each agent id. Never send these to the browser. */
export function santaAgentId(look: SantaLook, frame: SantaFrame) {
  if (look === "black" && frame === "wide") return process.env.LEMONSLICE_AGENT_ID_BLACK_WIDE;
  if (look === "black") return process.env.LEMONSLICE_AGENT_ID_BLACK;
  if (frame === "wide") return process.env.LEMONSLICE_AGENT_ID_WIDE;
  return process.env.LEMONSLICE_AGENT_ID;
}

export function santaAgentReady(look: SantaLook, frame: SantaFrame) {
  return Boolean(process.env.LEMONSLICE_API_KEY && santaAgentId(look, frame));
}

function assertServer() {
  if (typeof window !== "undefined") {
    throw new Error("LemonSlice requests stay on the server.");
  }
}

function apiKey() {
  assertServer();
  const key = process.env.LEMONSLICE_API_KEY;
  if (!key) {
    throw new Error("Set LEMONSLICE_API_KEY on the server before opening a Santa session.");
  }
  return key;
}

async function lemonFetch(url: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: {
      "X-API-Key": apiKey(),
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const body = (await response.json().catch(() => null)) as { detail?: string } | null;
  if (!response.ok) {
    throw new Error(body?.detail || "LemonSlice did not accept the request.");
  }
  return body;
}

export function missingSantaMessage(look: SantaLook, frame: SantaFrame) {
  const who = look === "black" ? "Black Santa" : "Traditional Santa";
  const shape = frame === "wide" ? "16:9" : "portrait";
  return `The ${shape} ${who} is not connected yet.`;
}

export async function createHostedSession(frame: SantaFrame = "portrait", look: SantaLook = "classic"): Promise<HostedRoom> {
  const agentId = santaAgentId(look, frame);
  if (!agentId) {
    throw new Error(missingSantaMessage(look, frame));
  }
  const body = (await lemonFetch(ROOMS_URL, {
    method: "POST",
    body: JSON.stringify({ agent_id: agentId }),
  })) as {
    room_url?: string;
    token?: string;
    image_url?: string;
    session_id?: string;
  } | null;

  if (!body?.room_url || !body.token || !body.session_id) {
    throw new Error("LemonSlice did not return a room for this visit.");
  }

  return {
    roomUrl: body.room_url,
    token: body.token,
    imageUrl: body.image_url ?? "",
    sessionId: body.session_id,
  };
}

export async function getHostedSession(sessionId: string): Promise<HostedSession> {
  const body = (await lemonFetch(`${ROOMS_URL}/${encodeURIComponent(sessionId)}`)) as {
    session_status?: HostedSessionStatus;
    cost?: number;
    llm_ended_reason?: string;
  } | null;

  const sessionStatus = body?.session_status;
  if (!sessionStatus) {
    throw new Error("LemonSlice did not return a session status.");
  }

  return {
    sessionStatus,
    credits: sessionStatus === "COMPLETED" && typeof body?.cost === "number" ? body.cost : null,
    endedReason: body?.llm_ended_reason ?? null,
  };
}

export function isConfirmedComplete(session: HostedSession) {
  return session.sessionStatus === "COMPLETED";
}

export async function terminateHostedSession(sessionId: string) {
  await lemonFetch(`https://lemonslice.com/api/liveai/sessions/${encodeURIComponent(sessionId)}/control`, {
    method: "POST",
    body: JSON.stringify({ event: "terminate" }),
  });
}
