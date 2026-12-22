import {
  createHostedSession,
  lemonSliceConfigured,
  missingSantaMessage,
  santaAgentReady,
  terminateHostedSession,
  type SantaFrame,
  type SantaLook,
} from "@/lib/lemonslice/server";
import { addLine, closeVisit, openVisit, rememberProviderSession } from "@/lib/operations/store";

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production" && !lemonSliceConfigured()) {
    return Response.json({ error: "Live visits are not connected yet." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as {
    action?: string;
    code?: string;
    visitId?: string;
    text?: string;
    status?: string;
    note?: string;
    frame?: string;
    santa?: string;
  } | null;
  const code = body?.code?.trim().toUpperCase() ?? "";
  if (!code) return Response.json({ error: "Missing code." }, { status: 400 });

  if (body?.action === "connect") {
    const frame: SantaFrame | null = body.frame === "wide" || body.frame === "portrait" ? body.frame : null;
    const look: SantaLook | null = body.santa === "black" || body.santa === "classic" ? body.santa : null;
    if (!frame || !look) return Response.json({ error: "Choose the Santa and the device shape." }, { status: 400 });
    if (!santaAgentReady(look, frame)) {
      return Response.json({ error: missingSantaMessage(look, frame) }, { status: 503 });
    }
    const opened = await openVisit(code);
    if ("error" in opened) return Response.json(opened, { status: 409 });
    try {
      const room = await createHostedSession(frame, look);
      await rememberProviderSession(opened.visit.id, room.sessionId);
      return Response.json({
        visitId: opened.visit.id,
        roomUrl: room.roomUrl,
        token: room.token,
      });
    } catch (error) {
      await closeVisit({
        code,
        visitId: opened.visit.id,
        status: "failed",
        note: "LemonSlice did not open a room.",
      });
      const message = error instanceof Error ? error.message : "Santa could not join.";
      return Response.json({ error: message }, { status: 502 });
    }
  }

  if (body?.action === "start") {
    const result = await openVisit(code);
    if ("error" in result) return Response.json(result, { status: 409 });
    return Response.json({ visitId: result.visit.id, conversationId: result.visit.conversationId });
  }

  if (body?.action === "line") {
    const text = body.text?.trim() ?? "";
    if (!body.visitId || text.length < 1) return Response.json({ error: "Write a message first." }, { status: 400 });
    if (text.startsWith("/")) return Response.json({ error: "That message cannot be sent." }, { status: 400 });
    const result = await addLine({ code, visitId: body.visitId, text, via: "typed" });
    if ("error" in result) return Response.json(result, { status: 409 });
    return Response.json({ ok: true });
  }

  if (body?.action === "hangup") {
    if (!body.visitId) return Response.json({ error: "This visit cannot be closed." }, { status: 400 });
    const closed = await closeVisit({
      code,
      visitId: body.visitId,
      status: "ended_early",
      note: body.note?.trim() || "The family hung up.",
    });
    if ("error" in closed) return Response.json(closed, { status: 404 });
    const sessionId = closed.visit.providerSessionId;
    if (sessionId) {
      await terminateHostedSession(sessionId).catch(() => undefined);
    }
    return Response.json({ ok: true });
  }

  if (body?.action === "end") {
    const status = body.status;
    if (
      !body.visitId ||
      (status !== "ended_early" && status !== "dropped" && status !== "failed" && status !== "timed_out")
    ) {
      return Response.json({ error: "This visit cannot be marked complete from the browser." }, { status: 400 });
    }
    const result = await closeVisit({
      code,
      visitId: body.visitId,
      status,
      note: body.note?.trim() || "The visit ended before Santa confirmed it.",
    });
    if ("error" in result) return Response.json(result, { status: 404 });
    return Response.json({ ok: true, providerConfirmed: false });
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}
