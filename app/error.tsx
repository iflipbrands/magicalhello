"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="wrap max-w-xl py-20">
      <h1 className="text-4xl text-balance sm:text-5xl">Something got tangled.</h1>
      <p className="mt-4 text-lg leading-8 text-ink-soft">The page did not load. You can try again.</p>
      <div className="mt-6">
        <Button onClick={() => reset()}>Try again</Button>
      </div>
    </section>
  );
}
