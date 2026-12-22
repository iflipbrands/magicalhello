import type { Metadata } from "next";
import Link from "next/link";
import { faqItems } from "@/lib/faq";

export const metadata: Metadata = { title: "Questions" };

export default function QuestionsPage() {
  return (
    <section className="wrap max-w-3xl py-12 sm:py-20">
      <Link href="/" className="text-sm font-semibold text-pine">
        Back home
      </Link>
      <p className="mt-8 text-sm font-semibold uppercase tracking-[0.18em] text-red">Questions</p>
      <h1 className="mt-3 text-4xl text-balance sm:text-6xl">For parents</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-ink-soft">The short version of how a visit works.</p>
      <div className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
        {faqItems.map((item) => (
          <details key={item.question} className="group py-5">
            <summary className="flex cursor-pointer items-center justify-between gap-4 text-left text-lg font-semibold">
              {item.question}
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream-deep text-xl leading-none text-red group-open:rotate-45"
                aria-hidden
              >
                +
              </span>
            </summary>
            <p className="max-w-2xl pt-3 leading-7 text-ink-soft">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
