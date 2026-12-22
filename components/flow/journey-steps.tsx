const steps = [
  { id: 1, label: "Basic details" },
  { id: 2, label: "Payment" },
  { id: 3, label: "Activation" },
  { id: 4, label: "Time and date" },
] as const;

export type JourneyStep = (typeof steps)[number]["id"];

export function JourneySteps({ current }: { current: JourneyStep }) {
  return (
    <nav aria-label="Steps">
      <ol className="grid grid-cols-4">
        {steps.map((step) => {
          const active = step.id === current;
          const done = step.id < current;
          return (
            <li
              key={step.id}
              aria-current={active ? "step" : undefined}
              className="relative flex flex-col items-center px-0.5 text-center"
            >
              {step.id > 1 ? (
                <span
                  className={`absolute top-3.5 right-1/2 left-0 h-px ${done || active ? "bg-pine" : "bg-ink/15"}`}
                  aria-hidden
                />
              ) : null}
              {step.id < steps.length ? (
                <span className={`absolute top-3.5 right-0 left-1/2 h-px ${done ? "bg-pine" : "bg-ink/15"}`} aria-hidden />
              ) : null}
              <span
                className={`relative z-10 grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${
                  active ? "bg-red text-cream" : done ? "bg-pine text-cream" : "bg-paper text-ink-soft ring-1 ring-ink/15"
                }`}
              >
                {step.id}
              </span>
              <span
                className={`mt-2 text-[0.68rem] leading-tight font-semibold sm:text-xs ${active ? "text-ink" : "text-ink-soft"}`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
