import Link from "next/link";
import type { ReactNode } from "react";

export function FlowIntro({
  backHref,
  backLabel,
  eyebrow,
  title,
  lede,
}: {
  backHref: string;
  backLabel: string;
  eyebrow?: string;
  title: string;
  lede?: ReactNode;
}) {
  return (
    <div className="max-w-3xl">
      <Link href={backHref} className="text-sm font-semibold text-pine">
        {backLabel}
      </Link>
      {eyebrow ? <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-red">{eyebrow}</p> : null}
      <h1 className={`${eyebrow ? "mt-3" : "mt-6"} text-4xl text-balance sm:text-5xl`}>{title}</h1>
      {lede ? <div className="mt-4 text-lg leading-8 text-ink-soft">{lede}</div> : null}
    </div>
  );
}
