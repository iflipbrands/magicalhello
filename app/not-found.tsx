import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="wrap max-w-xl py-20">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-red">Missing page</p>
      <h1 className="mt-3 text-4xl text-balance sm:text-5xl">This page wandered off.</h1>
      <p className="mt-4 text-lg leading-8 text-ink-soft">
        The link may be old. Your Santa Pass, if you have one on this device, is still under Magical Hello.
      </p>
      <Button href="/" className="mt-6">
        Back home
      </Button>
    </section>
  );
}
