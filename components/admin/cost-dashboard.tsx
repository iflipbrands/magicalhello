"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { productConfig } from "@/lib/config";
import {
  getCostSnapshot,
  getServerCostSnapshot,
  resetCostAssumptions,
  saveCostAssumptions,
  subscribeCosts,
} from "@/lib/cost-store";
import { formatMoney } from "@/lib/format";
import { estimateProviderCosts, type CostAssumptions } from "@/lib/provider-costs";

function dollars(cents: number) {
  return (cents / 100).toFixed(2);
}

export function CostDashboard() {
  const saved = useSyncExternalStore(subscribeCosts, getCostSnapshot, getServerCostSnapshot);
  const [draft, setDraft] = useState<CostAssumptions | null>(null);
  const values = draft ?? saved;
  const plannedMinutes = productConfig.session.durationSeconds / 60;
  const estimate = estimateProviderCosts({
    assumptions: values,
    videoMinutesUsed: 0,
    hostedMinutesUsed: 0,
    completedSessions: 0,
    plannedSessionMinutes: plannedMinutes,
  });
  const over = estimate.nextSessionOverTarget || estimate.exhaustedOverTarget;

  function update(patch: Partial<CostAssumptions>) {
    setDraft({ ...values, ...patch });
  }

  return (
    <div className="mt-10 grid gap-8">
      {over ? (
        <p className="rounded-2xl bg-red px-4 py-3 font-semibold text-cream" role="alert">
          The estimated variable cost for a {plannedMinutes}-minute visit is above{" "}
          {formatMoney(values.variableTargetCents)}. Check the rates before launch.
        </p>
      ) : (
        <p className="rounded-2xl bg-pine px-4 py-3 text-cream">
          A {plannedMinutes}-minute visit stays at or under {formatMoney(values.variableTargetCents)} in estimated
          variable provider cost, including after the included video minutes are used.
        </p>
      )}

      <section className="grid gap-4 rounded-[1.6rem] bg-paper p-6 ring-1 ring-ink/10 sm:grid-cols-2">
        <h2 className="text-3xl sm:col-span-2">Estimated provider costs</h2>
        <Report label="Subscription" value={formatMoney(estimate.subscriptionCents)} />
        <Report label="Included video minutes used" value={`${estimate.includedVideoMinutes} of ${values.includedVideoMinutes}`} />
        <Report label="Additional video minutes" value={String(estimate.additionalVideoMinutes)} />
        <Report label="Hosted conversation minutes" value={String(estimate.hostedMinutes)} />
        <Report label="Estimated usage charges" value={formatMoney(estimate.variableCents)} />
        <Report label="Total estimated provider costs" value={formatMoney(estimate.totalCents)} />
        <Report
          label="Variable cost for the next visit"
          value={formatMoney(estimate.nextSessionVariableCents)}
        />
        <Report
          label="Variable cost after the allowance"
          value={formatMoney(estimate.allowanceExhaustedVariableCents)}
        />
        <p className="text-sm leading-6 text-ink-soft sm:col-span-2">
          No completed Santa session has been confirmed by LemonSlice, so the cost per completed session is not
          shown. The included-minute credit value ({formatMoney(values.includedVideoCreditCentsPerMinute)} per minute)
          is not added on top of the subscription. Hosted conversation time is counted separately from video time.
        </p>
      </section>

      <form
        className="grid gap-5 rounded-[1.6rem] bg-paper p-6 ring-1 ring-ink/10"
        onSubmit={(event) => {
          event.preventDefault();
          saveCostAssumptions(values);
          setDraft(null);
        }}
      >
        <h2 className="text-3xl">Cost assumptions</h2>
        <p className="leading-7 text-ink-soft">
          These figures are saved in this browser for planning. They do not change a LemonSlice invoice. The public
          calendar still allows {productConfig.session.maxSimultaneous} visits at once until Supabase enforces capacity.
        </p>
        <Field label="Plan name">
          <TextInput value={values.planName} onChange={(event) => update({ planName: event.target.value })} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <MoneyField
            label="Monthly subscription"
            cents={values.subscriptionCents}
            onCents={(subscriptionCents) => update({ subscriptionCents })}
          />
          <MoneyField
            label="Variable target per visit"
            cents={values.variableTargetCents}
            onCents={(variableTargetCents) => update({ variableTargetCents })}
          />
          <Field label="Included video minutes" hint="Used before additional video minutes are charged.">
            <TextInput
              inputMode="decimal"
              value={String(values.includedVideoMinutes)}
              onChange={(event) => update({ includedVideoMinutes: Number(event.target.value) })}
            />
          </Field>
          <MoneyField
            label="Included minute credit value"
            cents={values.includedVideoCreditCentsPerMinute}
            hint="Shown for reference. Not added to the estimate."
            onCents={(includedVideoCreditCentsPerMinute) => update({ includedVideoCreditCentsPerMinute })}
          />
          <MoneyField
            label="Additional video, per minute"
            cents={values.additionalVideoCentsPerMinute}
            onCents={(additionalVideoCentsPerMinute) => update({ additionalVideoCentsPerMinute })}
          />
          <MoneyField
            label="Hosted conversation, per minute"
            cents={values.hostedConversationCentsPerMinute}
            hint="Tracked separately. Not added to the video rate unless both apply."
            onCents={(hostedConversationCentsPerMinute) => update({ hostedConversationCentsPerMinute })}
          />
          <Field label="Simultaneous visits">
            <TextInput
              inputMode="numeric"
              value={String(values.maxSimultaneous)}
              onChange={(event) => update({ maxSimultaneous: Number(event.target.value) })}
            />
          </Field>
          <Field label="Provider session limit, minutes">
            <TextInput
              inputMode="decimal"
              value={String(values.providerMaxSessionMinutes)}
              onChange={(event) => update({ providerMaxSessionMinutes: Number(event.target.value) })}
            />
          </Field>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit">Save assumptions</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              resetCostAssumptions();
              setDraft(null);
            }}
          >
            Restore Starter assumptions
          </Button>
        </div>
      </form>
    </div>
  );
}

function Report({ label, value }: { label: string; value: string }) {
  return (
    <p>
      <span className="block text-sm font-semibold uppercase tracking-[0.12em] text-pine">{label}</span>
      <span className="mt-1 block text-2xl">{value}</span>
    </p>
  );
}

function MoneyField({
  label,
  cents,
  hint,
  onCents,
}: {
  label: string;
  cents: number;
  hint?: string;
  onCents: (cents: number) => void;
}) {
  const [text, setText] = useState<string | null>(null);

  return (
    <Field label={label} hint={hint}>
      <TextInput
        inputMode="decimal"
        value={text ?? dollars(cents)}
        onChange={(event) => {
          setText(event.target.value);
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onCents(Math.round(next * 100));
        }}
        onBlur={() => setText(null)}
      />
    </Field>
  );
}
