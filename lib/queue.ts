/**
 * Unused by the launch journey. Visits are appointments, not a waiting line.
 * Kept only so a future capacity tool can reuse the same math.
 */
export function estimateWaitSeconds(input: {
  activeRemainingSeconds: number[];
  peopleAhead: number;
  durationSeconds: number;
  maxSimultaneous: number;
  protectedReservationSeconds?: number;
}) {
  const capacity = Math.max(1, input.maxSimultaneous);
  const ends = Array.from({ length: capacity }, (_, index) =>
    Math.max(0, input.activeRemainingSeconds[index] ?? 0),
  );

  const protectedFor = Math.max(0, input.protectedReservationSeconds ?? 0);
  if (protectedFor > 0) {
    let soonest = 0;
    for (let index = 1; index < ends.length; index += 1) {
      if (ends[index] < ends[soonest]) soonest = index;
    }
    ends[soonest] = Math.max(ends[soonest], protectedFor);
  }

  const peopleAhead = Math.max(0, Math.floor(input.peopleAhead));
  const duration = Math.max(1, input.durationSeconds);
  for (let person = 0; person < peopleAhead; person += 1) {
    let soonest = 0;
    for (let index = 1; index < ends.length; index += 1) {
      if (ends[index] < ends[soonest]) soonest = index;
    }
    ends[soonest] += duration;
  }

  return Math.min(...ends);
}
