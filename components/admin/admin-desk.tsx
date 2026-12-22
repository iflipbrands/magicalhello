"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { productConfig } from "@/lib/config";
import { formatAppointment, formatMoney } from "@/lib/format";
import type {
  CheckoutRecord,
  ConversationRecord,
  HomepageNoteRecord,
  License,
  OperationsData,
  OrderRecord,
  ProblemRecord,
  TestimonialRecord,
  VisitRecord,
} from "@/lib/operations/types";
import { cn } from "@/lib/cn";

const tabs = [
  { id: "live", label: "Live" },
  { id: "payments", label: "Payments" },
  { id: "codes", label: "Codes" },
  { id: "gifts", label: "Gifts" },
  { id: "problems", label: "Problems" },
  { id: "testimonials", label: "Testimonials" },
  { id: "costs", label: "Costs" },
  { id: "santa", label: "Santa" },
  { id: "setup", label: "Setup" },
] as const;

type TabId = (typeof tabs)[number]["id"];

const statusLabel: Record<VisitRecord["status"], string> = {
  open: "Still open",
  ended_early: "Ended early",
  dropped: "Dropped",
  failed: "Failed",
  timed_out: "Timed out",
  completed: "Completed",
};

function when(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

function remainingLabel(startedAt: string) {
  const left = Math.max(0, productConfig.session.durationSeconds - (Date.now() - new Date(startedAt).getTime()) / 1000);
  const minutes = Math.floor(left / 60);
  const seconds = Math.floor(left % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")} left`;
}

export function AdminDesk({
  costs,
  santa,
  setup,
}: {
  costs: ReactNode;
  santa: ReactNode;
  setup: ReactNode;
}) {
  const [tab, setTab] = useState<TabId>("live");
  const [data, setData] = useState<OperationsData | null>(null);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");

  async function load() {
    setError("");
    const response = await fetch("/api/admin/orders");
    if (!response.ok) {
      setError("The operations list did not load.");
      return;
    }
    setData((await response.json()) as OperationsData);
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (tab !== "live") return;
    const timer = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(timer);
  }, [tab]);

  async function changeLicense(action: "revoke" | "reissue", licenseId: string) {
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
    setNotice(action === "reissue" && body.license ? `New code ${body.license.code}` : "Code revoked.");
    setReason("");
    await load();
  }

  return (
    <div className="mt-8">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Admin sections">
        {tabs.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={cn(
                "min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold",
                selected ? "bg-pine text-cream" : "bg-paper text-ink ring-1 ring-ink/10",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div className="mt-4" role="tabpanel">
        {tab === "costs" ? costs : null}
        {tab === "santa" ? santa : null}
        {tab === "setup" ? setup : null}
        {tab === "live" || tab === "payments" || tab === "codes" || tab === "gifts" || tab === "problems" || tab === "testimonials" ? (
          <section className="rounded-[1.6rem] bg-paper p-6 ring-1 ring-ink/10">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-3xl">
                  {tab === "live"
                    ? "Live rooms"
                    : tab === "payments"
                      ? "Payments"
                      : tab === "codes"
                        ? "Codes"
                        : tab === "gifts"
                          ? "Gift cards"
                        : tab === "problems"
                          ? "Call problems"
                          : "Testimonials"}
                </h2>
                <p className="mt-2 max-w-2xl leading-7 text-ink-soft">
                  {tab === "live"
                    ? "Three Santas can talk at once. This list refreshes on its own."
                    : tab === "payments"
                      ? "Every checkout, paid or not, with the code that belongs to it."
                        : tab === "codes"
                        ? "Revoke a code, issue a new one, or give another try after a used call."
                        : tab === "gifts"
                          ? "Make a gift card, send it to someone, and see which cards have been used."
                        : tab === "problems"
                          ? "Families can report a call problem with their code. Give another try from here."
                          : "Ratings and notes from after the call. Put a note on the homepage when you want it there."}
                </p>
              </div>
              <Button type="button" variant="secondary" onClick={() => void load()}>
                Refresh
              </Button>
            </div>
            {error ? <p className="mt-4 font-semibold text-red">{error}</p> : null}
            {notice ? <p className="mt-4 font-semibold text-pine">{notice}</p> : null}
            {!data ? (
              <p className="mt-4 text-sm leading-6 text-ink-soft">Loading the passes stored on this machine…</p>
            ) : tab === "live" ? (
              <LivePanel data={data} />
            ) : tab === "payments" ? (
              <PaymentsPanel data={data} query={query} onQuery={setQuery} />
            ) : tab === "codes" ? (
              <CodesPanel
                data={data}
                query={query}
                reason={reason}
                busy={busy}
                onQuery={setQuery}
                onReason={setReason}
                onRevoke={(id) => void changeLicense("revoke", id)}
                onReissue={(id) => void changeLicense("reissue", id)}
              />
            ) : tab === "gifts" ? (
              <GiftsPanel data={data} onChanged={() => void load()} onNotice={setNotice} />
            ) : tab === "problems" ? (
              <ProblemsPanel
                data={data}
                reason={reason}
                busy={busy}
                onReason={setReason}
                onReissue={(id) => void changeLicense("reissue", id)}
              />
            ) : (
              <TestimonialsPanel data={data} onChanged={() => void load()} />
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}

function LivePanel({ data }: { data: OperationsData }) {
  const open = data.visits.filter((visit) => visit.status === "open");
  const rooms = Array.from({ length: productConfig.session.maxSimultaneous }, (_, index) => open[index] ?? null);

  return (
    <div className="mt-6 grid gap-4">
      <ul className="grid gap-3 lg:grid-cols-3">
        {rooms.map((visit, index) => {
          const license = visit ? data.licenses.find((item) => item.id === visit.licenseId) : null;
          const order = visit ? data.orders.find((item) => item.id === visit.orderId) : null;
          return (
            <li key={visit?.id ?? `open-${index}`} className="rounded-2xl bg-cream p-4">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-red">Room {index + 1}</p>
              {visit && license ? (
                <>
                  <p className="mt-2 font-mono text-lg">{license.code}</p>
                  <p className="mt-1 text-sm text-ink-soft">{order?.santa === "black" ? "Black Santa" : "Traditional Santa"}</p>
                  <p className="mt-2 text-sm leading-6">Started {when(visit.startedAt)}</p>
                  <p className="text-sm font-semibold text-pine">{remainingLabel(visit.startedAt)}</p>
                </>
              ) : (
                <p className="mt-3 text-lg">Open</p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="rounded-2xl bg-cream p-4">
        <h3 className="text-2xl">Waiting now</h3>
        {data.waiting.length === 0 ? (
          <p className="mt-2 text-sm leading-6 text-ink-soft">No families are in line.</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {data.waiting.map((item, index) => (
              <li key={item.code} className="flex flex-col justify-between gap-1 rounded-2xl bg-paper px-3 py-2 sm:flex-row">
                <span className="font-mono text-sm">
                  {index + 1}. {item.code}
                </span>
                <span className="text-sm text-ink-soft">Joined {when(item.joinedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function PaymentsPanel({
  data,
  query,
  onQuery,
}: {
  data: OperationsData;
  query: string;
  onQuery: (value: string) => void;
}) {
  const needle = query.trim().toLowerCase();
  const rows = data.checkouts
    .slice()
    .reverse()
    .filter((checkout) => paymentHaystack(data, checkout).includes(needle));

  return (
    <div className="mt-6 grid gap-4">
      <Field label="Find a payment">
        <TextInput value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Email, name, or code" />
      </Field>
      {rows.length === 0 ? (
        <p className="leading-7 text-ink-soft">No payments match that search.</p>
      ) : (
        <ul className="grid gap-3">
          {rows.map((checkout) => {
            const order = checkout.orderId ? data.orders.find((item) => item.id === checkout.orderId) : null;
            const license = order ? data.licenses.find((item) => item.id === order.licenseId) : null;
            return (
              <li key={checkout.id} className="rounded-2xl bg-cream p-4">
                <div className="flex flex-col justify-between gap-2 sm:flex-row">
                  <div>
                    <p className="font-semibold">{checkout.email}</p>
                    <p className="text-sm text-ink-soft">
                      {checkout.parentName} · {checkout.location}
                    </p>
                  </div>
                  <p className="text-sm capitalize text-ink-soft">{checkout.status}</p>
                </div>
                <p className="mt-3 text-sm leading-6">
                  {formatMoney(checkout.amountCents)} · {when(checkout.createdAt)}
                  {checkout.giftCode ? ` · Gift ${checkout.giftCode}` : ""}
                </p>
                <p className="mt-1 font-mono text-sm">{license?.code ?? "No code yet"}</p>
                {order?.appointmentStartUtc && order.appointmentTimezone ? (
                  <p className="mt-1 text-sm text-ink-soft">
                    Call {formatAppointment(order.appointmentStartUtc, order.appointmentTimezone)}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function paymentHaystack(data: OperationsData, checkout: CheckoutRecord) {
  const order = checkout.orderId ? data.orders.find((item) => item.id === checkout.orderId) : null;
  const license = order ? data.licenses.find((item) => item.id === order.licenseId) : null;
  return [checkout.email, checkout.parentName, checkout.status, license?.code ?? "", checkout.giftCode ?? ""].join(" ").toLowerCase();
}

function GiftsPanel({
  data,
  onChanged,
  onNotice,
}: {
  data: OperationsData;
  onChanged: () => void;
  onNotice: (value: string) => void;
}) {
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const gifts = (data.giftCards ?? []).slice().reverse();

  async function act(body: Record<string, string>) {
    setBusy(true);
    onNotice("");
    const response = await fetch("/api/admin/gifts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = (await response.json()) as { error?: string; warning?: string; gift?: { code: string } };
    setBusy(false);
    if (!response.ok) {
      onNotice(result.error || "The gift card was not changed.");
      return false;
    }
    if (result.warning) onNotice(result.warning);
    else if (body.action === "create" && result.gift) onNotice(`Gift card ${result.gift.code} is ready.`);
    else if (body.action === "send") onNotice("Gift card sent.");
    else onNotice("Gift card turned off.");
    onChanged();
    return true;
  }

  return (
    <div className="mt-6 grid gap-5">
      <form
        className="grid gap-3 rounded-2xl bg-cream p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void act({
            action: "create",
            recipientName,
            recipientEmail,
            note,
          }).then((ok) => {
            if (!ok) return;
            setRecipientName("");
            setRecipientEmail("");
            setNote("");
          });
        }}
      >
        <Field label="Recipient name">
          <TextInput value={recipientName} onChange={(event) => setRecipientName(event.target.value)} />
        </Field>
        <Field label="Recipient email" hint="If you add an email, Magical Hello tries to send the gift card.">
          <TextInput type="email" value={recipientEmail} onChange={(event) => setRecipientEmail(event.target.value)} />
        </Field>
        <Field label="Note">
          <TextArea value={note} onChange={(event) => setNote(event.target.value)} />
        </Field>
        <Button type="submit" disabled={busy}>
          Make a gift card
        </Button>
      </form>
      {gifts.length === 0 ? (
        <p className="leading-7 text-ink-soft">No gift cards yet.</p>
      ) : (
        <ul className="grid gap-3">
          {gifts.map((gift) => (
            <li key={gift.id} className="rounded-2xl bg-cream p-4">
              <div className="flex flex-col justify-between gap-2 sm:flex-row">
                <p className="font-mono text-lg">{gift.code}</p>
                <p className="text-sm capitalize text-ink-soft">{gift.status}</p>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                {gift.recipientName || "No name yet"}
                {gift.recipientEmail ? ` · ${gift.recipientEmail}` : ""}
                {gift.sentAt ? " · Sent" : ""}
              </p>
              {gift.note ? <p className="mt-1 text-sm leading-6">{gift.note}</p> : null}
              {gift.status === "unused" ? (
                <GiftSendRow
                  giftId={gift.id}
                  initialEmail={gift.recipientEmail ?? ""}
                  initialName={gift.recipientName ?? ""}
                  busy={busy}
                  onSend={(recipientEmail, recipientName) =>
                    void act({ action: "send", giftId: gift.id, recipientEmail, recipientName })
                  }
                  onRevoke={() => void act({ action: "revoke", giftId: gift.id })}
                />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function GiftSendRow({
  giftId,
  initialEmail,
  initialName,
  busy,
  onSend,
  onRevoke,
}: {
  giftId: string;
  initialEmail: string;
  initialName: string;
  busy: boolean;
  onSend: (email: string, name: string) => void;
  onRevoke: () => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [name, setName] = useState(initialName);
  return (
    <div className="mt-3 grid gap-2">
      <Field label="Send to email">
        <TextInput id={`gift-email-${giftId}`} type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      </Field>
      <Field label="Send to name">
        <TextInput value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" disabled={busy || !email.includes("@")} onClick={() => onSend(email, name)}>
          Send gift card
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={onRevoke}>
          Turn off
        </Button>
      </div>
    </div>
  );
}

function CodesPanel({
  data,
  query,
  reason,
  busy,
  onQuery,
  onReason,
  onRevoke,
  onReissue,
}: {
  data: OperationsData;
  query: string;
  reason: string;
  busy: boolean;
  onQuery: (value: string) => void;
  onReason: (value: string) => void;
  onRevoke: (id: string) => void;
  onReissue: (id: string) => void;
}) {
  const needle = query.trim().toLowerCase();
  const orders = data.orders.filter((order) => codeHaystack(data, order).includes(needle));

  return (
    <div className="mt-6 grid gap-4">
      <Field label="Find a code, email, or visit">
        <TextInput value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Email, code, or conversation id" />
      </Field>
      <Field label="Reason for the next revoke or new code" hint="Required. This stays on the order.">
        <TextInput value={reason} onChange={(event) => onReason(event.target.value)} />
      </Field>
      {orders.length === 0 ? (
        <p className="leading-7 text-ink-soft">No codes match that search.</p>
      ) : (
        orders
          .slice()
          .reverse()
          .map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              licenses={data.licenses.filter((item) => item.orderId === order.id)}
              visits={data.visits.filter((item) => item.orderId === order.id)}
              conversations={data.conversations}
              busy={busy}
              onRevoke={onRevoke}
              onReissue={onReissue}
            />
          ))
      )}
    </div>
  );
}

function codeHaystack(data: OperationsData, order: OrderRecord) {
  const licenses = data.licenses.filter((item) => item.orderId === order.id);
  const visits = data.visits.filter((item) => item.orderId === order.id);
  const conversations = visits.flatMap((visit) => data.conversations.filter((item) => item.id === visit.conversationId));
  return [order.email, order.parentName ?? "", ...licenses.map((item) => item.code), ...visits.map((item) => item.id), ...conversations.map((item) => item.id)]
    .join(" ")
    .toLowerCase();
}

function ProblemsPanel({
  data,
  reason,
  busy,
  onReason,
  onReissue,
}: {
  data: OperationsData;
  reason: string;
  busy: boolean;
  onReason: (value: string) => void;
  onReissue: (id: string) => void;
}) {
  return (
    <div className="mt-6 grid gap-4">
      <Field label="Reason for giving another try" hint="Required. This stays on the order.">
        <TextInput value={reason} onChange={(event) => onReason(event.target.value)} />
      </Field>
      {data.problems.length === 0 ? (
        <p className="leading-7 text-ink-soft">No call problems have been reported.</p>
      ) : (
        <ul className="grid gap-3">
          {data.problems.map((problem) => (
            <ProblemCard
              key={problem.id}
              problem={problem}
              license={currentLicense(data, problem)}
              busy={busy}
              onReissue={onReissue}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function currentLicense(data: OperationsData, problem: ProblemRecord) {
  const reported = data.licenses.find((item) => item.code === problem.code);
  if (!reported) return null;
  const order = data.orders.find((item) => item.id === reported.orderId);
  return data.licenses.find((item) => item.id === order?.licenseId) ?? reported;
}

function ProblemCard({
  problem,
  license,
  busy,
  onReissue,
}: {
  problem: ProblemRecord;
  license: License | null;
  busy: boolean;
  onReissue: (id: string) => void;
}) {
  return (
    <li className="rounded-2xl bg-cream p-4">
      <p className="font-mono text-sm">{problem.code}</p>
      <p className="mt-1 text-sm leading-6 text-ink-soft">{problem.note}</p>
      <p className="mt-1 text-sm text-ink-soft">{when(problem.createdAt)}</p>
      {license ? <p className="mt-2 text-sm capitalize text-ink-soft">Current code {license.code} · {license.status}</p> : null}
      {license && (license.status === "used" || license.status === "revoked" || license.status === "active") ? (
        <Button type="button" variant="secondary" className="mt-3" disabled={busy} onClick={() => onReissue(license.id)}>
          {license.status === "used" ? "Give another try" : license.status === "revoked" ? "Issue a replacement" : "Issue a new code"}
        </Button>
      ) : null}
    </li>
  );
}

function TestimonialsPanel({ data, onChanged }: { data: OperationsData; onChanged: () => void }) {
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send(body: Record<string, string>) {
    setBusy(true);
    setNotice("");
    setFailed(false);
    const response = await fetch("/api/admin/testimonials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = (await response.json()) as { error?: string };
    setBusy(false);
    if (!response.ok) {
      setFailed(true);
      setNotice(result.error || "The homepage notes were not changed.");
      return;
    }
    setNotice("Homepage notes saved.");
    onChanged();
  }

  return (
    <div className="mt-6 grid gap-6">
      {notice ? <p className={failed ? "font-semibold text-red" : "font-semibold text-pine"}>{notice}</p> : null}
      <div>
        <h3 className="text-2xl">On the homepage</h3>
        <p className="mt-2 text-sm leading-6 text-ink-soft">These three notes are what families see. Edit them, or remove one to make room.</p>
        <ul className="mt-4 grid gap-3">
          {data.homepageNotes.map((note) => (
            <HomepageNoteEditor key={note.id} note={note} busy={busy} onSave={send} />
          ))}
        </ul>
      </div>
      <div>
        <h3 className="text-2xl">From the calls</h3>
        {data.testimonials.length === 0 ? (
          <p className="mt-2 leading-7 text-ink-soft">No ratings yet. After a call, families can leave stars and a short note.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {data.testimonials.map((item) => (
              <IncomingNote
                key={item.id}
                item={item}
                onHomepage={data.homepageNotes.some((note) => note.testimonialId === item.id)}
                busy={busy}
                onPublish={send}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function HomepageNoteEditor({
  note,
  busy,
  onSave,
}: {
  note: HomepageNoteRecord;
  busy: boolean;
  onSave: (body: Record<string, string>) => Promise<void>;
}) {
  const [quote, setQuote] = useState(note.quote);
  const [name, setName] = useState(note.name);
  const [by, setBy] = useState(note.by);

  useEffect(() => {
    setQuote(note.quote);
    setName(note.name);
    setBy(note.by);
  }, [note.by, note.name, note.quote]);

  return (
    <li className="rounded-2xl bg-cream p-4">
      <Field label="Note">
        <TextArea value={quote} onChange={(event) => setQuote(event.target.value)} maxLength={280} />
      </Field>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Name on the homepage">
          <TextInput value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Line under the name">
          <TextInput value={by} onChange={(event) => setBy(event.target.value)} />
        </Field>
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          disabled={busy}
          onClick={() => void onSave({ action: "update", id: note.id, quote, name, by })}
        >
          Save this note
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void onSave({ action: "remove", id: note.id })}>
          Remove from homepage
        </Button>
      </div>
    </li>
  );
}

function IncomingNote({
  item,
  onHomepage,
  busy,
  onPublish,
}: {
  item: TestimonialRecord;
  onHomepage: boolean;
  busy: boolean;
  onPublish: (body: Record<string, string>) => Promise<void>;
}) {
  const [name, setName] = useState("A Magical Hello family");
  const [by, setBy] = useState(`${item.stars} ${item.stars === 1 ? "star" : "stars"}`);
  const stars = useMemo(() => "★".repeat(item.stars) + "☆".repeat(5 - item.stars), [item.stars]);

  return (
    <li className="rounded-2xl bg-cream p-4">
      <p className="text-gold">{stars}</p>
      <p className="mt-2 font-mono text-sm">{item.code}</p>
      <p className="mt-2 leading-7">{item.text || "No written note. Stars only."}</p>
      <p className="mt-1 text-sm text-ink-soft">{when(item.createdAt)}</p>
      {item.text ? (
        <>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Name on the homepage">
              <TextInput value={name} onChange={(event) => setName(event.target.value)} />
            </Field>
            <Field label="Line under the name">
              <TextInput value={by} onChange={(event) => setBy(event.target.value)} />
            </Field>
          </div>
          <Button
            type="button"
            className="mt-3"
            disabled={busy}
            onClick={() => void onPublish({ action: "publish", testimonialId: item.id, name, by, quote: item.text })}
          >
            {onHomepage ? "Update homepage note" : "Put on homepage"}
          </Button>
        </>
      ) : null}
    </li>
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
            {order.parentName ?? "No parent name"} · {order.santa === "black" ? "Black Santa" : "Traditional Santa"}
          </p>
        </div>
        <p className="text-sm text-ink-soft">{when(order.createdAt)}</p>
      </div>
      {order.appointmentStartUtc && order.appointmentTimezone ? (
        <p className="mt-2 text-sm leading-6">Call {formatAppointment(order.appointmentStartUtc, order.appointmentTimezone)}</p>
      ) : (
        <p className="mt-2 text-sm text-ink-soft">No scheduled time. This family can wait in line.</p>
      )}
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
                    Issue a new code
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
                Started {when(visit.startedAt)}
                {visit.endedAt ? ` · Ended ${when(visit.endedAt)}` : ""}
              </p>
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
