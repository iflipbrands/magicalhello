import type { ReactNode } from "react";

export function PreviewNote({ children }: { children: ReactNode }) {
  return (
    <aside className="rounded-2xl bg-blush px-4 py-3 text-sm leading-6 text-ink ring-1 ring-red/15">
      <p className="font-semibold uppercase tracking-[0.14em] text-red">Preview</p>
      <div className="mt-1">{children}</div>
    </aside>
  );
}
