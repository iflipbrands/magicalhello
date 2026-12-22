import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const inputClass =
  "min-h-12 w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3 text-base text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] outline-none transition placeholder:text-ink-soft/60 focus:border-gold focus:ring-4 focus:ring-gold/25";

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && !error ? <span className="mt-2 block text-sm leading-6 text-ink-soft">{hint}</span> : null}
      {error ? <span className="mt-2 block text-sm font-semibold text-red">{error}</span> : null}
    </label>
  );
}

export function TextInput(props: React.ComponentProps<"input">) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function TextArea(props: React.ComponentProps<"textarea">) {
  return <textarea {...props} className={cn(inputClass, "min-h-28 resize-y", props.className)} />;
}
