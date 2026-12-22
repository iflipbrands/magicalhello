"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";

const talkLabel = "Talk to Santa";

const links = [
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#experience", label: "The Conversation" },
  { href: "/questions", label: "Questions" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const open = menuPath === pathname;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuPath(null);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-gold/25 bg-cream/90 text-ink backdrop-blur-md">
      <div className="flex w-full items-center justify-between gap-4 py-3 pl-3 pr-6 sm:pl-5 lg:pl-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/images/logo-red.png" alt="" width={44} height={44} priority className="h-11 w-11" />
          <span className="whitespace-nowrap font-display text-2xl leading-none text-ink sm:text-[1.65rem]">
            Magical Hello
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="text-sm font-semibold text-ink">
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="hidden sm:block">
            <Button href="/purchase">{talkLabel}</Button>
          </div>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-xl ring-1 ring-ink/15 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setMenuPath(open ? null : pathname)}
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <span aria-hidden className="flex w-5 flex-col gap-1.5">
              <span className="h-0.5 bg-ink" />
              <span className="h-0.5 bg-ink" />
              <span className="h-0.5 bg-ink" />
            </span>
          </button>
        </div>
      </div>
      {open ? (
        <nav
          id="mobile-menu"
          className="border-t border-gold/20 bg-cream px-5 py-5 lg:hidden"
          aria-label="Mobile"
        >
          <div className="grid gap-2">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-2xl px-3 py-3 text-lg font-semibold">
                {link.label}
              </Link>
            ))}
            <Button href="/purchase" className="mt-2 w-full">
              {talkLabel}
            </Button>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
