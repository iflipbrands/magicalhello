/**
 * Planning math for LemonSlice Starter.
 * The included-minute credit value is not added to the invoice.
 * Hosted conversation minutes are tracked apart from video minutes.
 * Verify these rates on the live billing page before launch.
 */

export type CostAssumptions = {
  planName: string;
  subscriptionCents: number;
  includedVideoMinutes: number;
  includedVideoCreditCentsPerMinute: number;
  additionalVideoCentsPerMinute: number;
  hostedConversationCentsPerMinute: number;
  maxSimultaneous: number;
  providerMaxSessionMinutes: number;
  variableTargetCents: number;
};

export const defaultCostAssumptions: CostAssumptions = {
  planName: "LemonSlice Starter",
  subscriptionCents: 800,
  includedVideoMinutes: 41,
  includedVideoCreditCentsPerMinute: 16,
  additionalVideoCentsPerMinute: 22,
  hostedConversationCentsPerMinute: 9,
  maxSimultaneous: 3,
  providerMaxSessionMinutes: 30,
  variableTargetCents: 100,
};

export type UsageEstimate = {
  includedVideoMinutes: number;
  additionalVideoMinutes: number;
  additionalVideoCents: number;
  hostedMinutes: number;
  hostedCents: number;
  variableCents: number;
  subscriptionCents: number;
  totalCents: number;
  perCompletedVariableCents: number | null;
  nextSessionVariableCents: number;
  allowanceExhaustedVariableCents: number;
  nextSessionOverTarget: boolean;
  exhaustedOverTarget: boolean;
};

function money(minutes: number, centsPerMinute: number) {
  return Math.round(minutes * centsPerMinute);
}

export function estimateProviderCosts(input: {
  assumptions: CostAssumptions;
  videoMinutesUsed: number;
  hostedMinutesUsed: number;
  completedSessions: number;
  plannedSessionMinutes: number;
}): UsageEstimate {
  const { assumptions } = input;
  const videoMinutesUsed = Math.max(0, input.videoMinutesUsed);
  const hostedMinutesUsed = Math.max(0, input.hostedMinutesUsed);
  const includedVideoMinutes = Math.min(videoMinutesUsed, assumptions.includedVideoMinutes);
  const additionalVideoMinutes = Math.max(0, videoMinutesUsed - assumptions.includedVideoMinutes);
  const additionalVideoCents = money(additionalVideoMinutes, assumptions.additionalVideoCentsPerMinute);
  const hostedCents = money(hostedMinutesUsed, assumptions.hostedConversationCentsPerMinute);
  const variableCents = additionalVideoCents + hostedCents;
  const planned = Math.max(0, input.plannedSessionMinutes);
  const allowanceLeft = Math.max(0, assumptions.includedVideoMinutes - videoMinutesUsed);
  const nextAdditional = Math.max(0, planned - allowanceLeft);
  const nextSessionVariableCents =
    money(nextAdditional, assumptions.additionalVideoCentsPerMinute) +
    money(planned, assumptions.hostedConversationCentsPerMinute);
  const allowanceExhaustedVariableCents =
    money(planned, assumptions.additionalVideoCentsPerMinute) +
    money(planned, assumptions.hostedConversationCentsPerMinute);

  return {
    includedVideoMinutes,
    additionalVideoMinutes,
    additionalVideoCents,
    hostedMinutes: hostedMinutesUsed,
    hostedCents,
    variableCents,
    subscriptionCents: assumptions.subscriptionCents,
    totalCents: assumptions.subscriptionCents + variableCents,
    perCompletedVariableCents:
      input.completedSessions > 0 ? Math.round(variableCents / input.completedSessions) : null,
    nextSessionVariableCents,
    allowanceExhaustedVariableCents,
    nextSessionOverTarget: nextSessionVariableCents > assumptions.variableTargetCents,
    exhaustedOverTarget: allowanceExhaustedVariableCents > assumptions.variableTargetCents,
  };
}
