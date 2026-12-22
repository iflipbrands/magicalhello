"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import type { ConversationRecord, License, OperationsData, OrderRecord, VisitRecord } from "@/lib/operations/types";

const statusLabel: Record<VisitRecord["status"], string> = {
  open: "Still open",
  ended_early: "Ended early",
  dropped: "Dropped",
  failed: "Failed",
  timed_out: "Timed out",
  completed: "Completed",
};

export function OrdersPanel() {
  const [data, setData] = useState<OperationsData | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setError("");
    const response = await fetch("/api/admin/orders");
    if (!response.ok) {
      setError("The order list did not load.");
      return;
    }
    setData((await response.json()) as OperationsData);
  }

  async function change(action: "revoke" | "reissue", licenseId: string) {
    if (reason.trim().length < 3) {
      setNotice("Write a reason first. It is kept with the change.");
      return;
    }
    setBusy(true);
    setNotice("");
    const response = await fetch("/api/admin/licenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, licenseId, reason: reason.trim() }),
    });
    const body = (await response.json()) as { error?: string; license?: License };
    setBusy(false);
    if (!response.ok) {
      setNotice(body.error || "The license was not changed.");
      return;
    }
    setNotice(action === "reissue" && body.license ? `New license ${body.license.code}` : "License revoked.");
    setReason("");
    await load();
  }

  const needle = query.trim().toLowerCase();
  const orders = (data?.orders ?? []).filter((order) => {
    if (!needle) return true;
    const licenses = data?.licenses.filter((item) => item.orderId === order.id) ?? [];
    const visits = data?.visits.filter((item) => item.orderId === order.id) ?? [];
    const conversations = visits.flatMap((visit) => data?.conversations.filter((item) => item.id === visit.conversationId) ?? []);
    const haystack = [
      order.email,
      order.childFirstName ?? "",
      ...licenses.map((item) => item.code),
      ...visits.map((item) => item.id),
      ...conversations.map((item) => item.id),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });

  return (
    <section className="mt-8 rounded-[1.6rem] bg-paper p-6 ring-1 ring-ink/10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-3xl">Orders and licenses</h2>
          <p className="mt-2 max-w-2xl leading-7 text-ink-soft">
            Revoke a pass that should not be used. If a pass is broken, issue a new one. The old code stops, and the
            new one has to be activated again. Minutes appear only after LemonSlice confirms them. The words of a
            visit are kept as text. Audio and video are not stored.
          </p>
        </div>
        <Button type="button" variant="secondary" onClick={() => void load()}>
          Refresh
        </Button>
      </div>
      {error ? <p className="mt-4 font-semibold text-red">{error}</p> : null}
      {data ? (
        <div className="mt-6 grid gap-4">
          <Field label="Find an order, license, visit, or conversation">
            <TextInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Email, code, or conversation id" />
          </Field>
          <Field label="Reason for the next revoke or new license" hint="Required. This stays on the order.">
            <TextInput value={reason} onChange={(event) => setReason(event.target.value)} />
          </Field>
          {notice ? <p className="font-semibold text-pine">{notice}</p> : null}
          {(data.problems ?? []).length > 0 ? (
            <div className="rounded-2xl bg-cream p-4">
              <h3 className="text-2xl">Call problems</h3>
              <ul className="mt-3 grid gap-3">
                {(data.problems ?? []).map((problem) => (
                  <li key={problem.id} className="rounded-2xl bg-paper p-3">
                    <p className="font-mono text-sm">{problem.code}</p>
                    <p className="mt-1 text-sm leading-6 text-ink-soft">{problem.note}</p>
                    <p className="mt-1 text-sm text-ink-soft">{new Date(problem.createdAt).toLocaleString()}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {orders.length === 0 ? (
            <p className="leading-7 text-ink-soft">
              No orders yet. A paid Santa Pass shows up here after Stripe confirms payment.
            </p>
          ) : (
            orders
              .slice()
              .reverse()
              .map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  licenses={(data.licenses ?? []).filter((item) => item.orderId === order.id)}
                  visits={(data.visits ?? []).filter((item) => item.orderId === order.id)}
                  conversations={data.conversations ?? []}
                  busy={busy}
                  onRevoke={(id) => void change("revoke", id)}
                  onReissue={(id) => void change("reissue", id)}
                />
              ))
          )}
        </div>
      ) : (
        <p className="mt-4 text-sm leading-6 text-ink-soft">Refresh to load the passes stored on this machine.</p>
      )}
    </section>
  );
}

function OrderCard({
  order,
  licenses,
  visits,
  conversations,
  busy,
  onRevoke,
  onReissue,
}: {
  order: OrderRecord;
  licenses: License[];
  visits: VisitRecord[];
  conversations: ConversationRecord[];
  busy: boolean;
  onRevoke: (id: string) => void;
  onReissue: (id: string) => void;
}) {
  const current = licenses.find((item) => item.id === order.licenseId);
  return (
    <article className="rounded-2xl bg-cream p-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row">
        <div>
          <p className="font-semibold">{order.email}</p>
          <p className="text-sm text-ink-soft">
            {order.deviceLabel ?? "No device yet"}
          </p>
        </div>
        <p className="text-sm text-ink-soft">{new Date(order.createdAt).toLocaleString()}</p>
      </div>
      <ul className="mt-4 grid gap-3">
        {licenses
          .slice()
          .reverse()
          .map((license) => (
            <li key={license.id} className="rounded-2xl bg-paper p-3">
              <p className="font-mono text-sm">{license.code}</p>
              <p className="mt-1 text-sm capitalize text-ink-soft">{license.status}</p>
              {license.id === current?.id && license.status === "active" ? (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Button type="button" variant="secondary" disabled={busy} onClick={() => onRevoke(license.id)}>
                    Revoke
                  </Button>
                  <Button type="button" variant="pine" disabled={busy} onClick={() => onReissue(license.id)}>
                    Issue a new license
                  </Button>
                </div>
              ) : null}
              {license.status === "revoked" || license.status === "used" ? (
                <Button type="button" variant="secondary" className="mt-3" disabled={busy} onClick={() => onReissue(license.id)}>
                  {license.status === "used" ? "Give another try" : "Issue a replacement"}
                </Button>
              ) : null}
            </li>
          ))}
      </ul>
      <div className="mt-4 grid gap-3">
        {visits.length === 0 ? <p className="text-sm text-ink-soft">No visit yet.</p> : null}
        {visits.map((visit) => {
          const conversation = conversations.find((item) => item.id === visit.conversationId);
          return (
            <div key={visit.id} className="rounded-2xl bg-paper p-3">
              <p className="font-semibold">{statusLabel[visit.status]}</p>
              <p className="mt-1 text-sm leading-6 text-ink-soft">{visit.outcomeNote}</p>
              <p className="mt-1 text-sm text-ink-soft">
                Video minutes: {visit.videoMinutes ?? "—"} · Hosted minutes: {visit.hostedMinutes ?? "—"}
                {visit.providerConfirmed ? "" : " · Santa has not confirmed this visit"}
              </p>
              <p className="mt-2 font-mono text-xs text-ink-soft">Conversation {conversation?.id}</p>
              {conversation && conversation.lines.length > 0 ? (
                <ol className="mt-3 grid gap-2">
                  {conversation.lines.map((line, index) => (
                    <li key={`${line.at}-${index}`} className="text-sm leading-6">
                      <span className="font-semibold capitalize">{line.speaker}</span>
                      <span className="text-ink-soft"> · {line.via}</span>
                      <span className="mt-1 block">{line.text}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-sm text-ink-soft">No words were saved for this visit.</p>
              )}
            </div>
          );
        })}
      </div>
    </article>
  );
}
