import type { ReactNode } from "react";
import Link from "next/link";

export function LegalPage({
  title,
  lede,
  children,
}: {
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <article className="legal wrap max-w-3xl py-12 sm:py-16">
      <Link href="/" className="text-sm font-semibold text-pine">
        Back home
      </Link>
      <h1 className="mt-6 text-4xl text-balance sm:text-5xl">{title}</h1>
      <p className="mt-4 text-lg">{lede}</p>
      {children}
    </article>
  );
}
