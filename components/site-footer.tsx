"use client";

import Image from "next/image";
import Link from "next/link";
import { productConfig } from "@/lib/config";
import { useMotion } from "@/components/motion-provider";

const links = [
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/questions", label: "Questions" },
  { href: "/support", label: "Support" },
  { href: `mailto:${productConfig.supportEmail}`, label: "Contact", external: true },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function SiteFooter() {
  const { ready, snow, systemReduce, setSnow } = useMotion();

  return (
    <footer className="relative z-40 bg-pine-deep text-cream">
      <div className="wrap py-8 text-center">
        <Link href="/" className="inline-flex flex-col items-center">
          <Image src="/images/logo-footer.png" alt="" width={64} height={64} className="h-16 w-16" />
          <p className="mt-3 font-display text-3xl">Magical Hello</p>
        </Link>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-cream/80">{productConfig.tagline}</p>
        <nav className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold" aria-label="Footer">
          {links.map((link) =>
            link.external ? (
              <a key={link.label} href={link.href} className="text-cream/90">
                {link.label}
              </a>
            ) : (
              <Link key={link.href} href={link.href} className="text-cream/90">
                {link.label}
              </Link>
            ),
          )}
        </nav>
        <div className="mt-5 flex flex-col items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={snow}
            disabled={!ready}
            onClick={() => setSnow(!snow)}
            className="inline-flex items-center gap-3 rounded-full bg-white/10 px-3 py-2 text-sm font-semibold disabled:opacity-60"
          >
            <span
              className={`relative h-6 w-11 rounded-full transition ${snow ? "bg-gold" : "bg-white/25"}`}
              aria-hidden
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-cream transition ${snow ? "left-5" : "left-0.5"}`}
              />
            </span>
            Falling snow
          </button>
          {ready && systemReduce && !snow ? (
            <p className="text-sm text-cream/70">Your device asked for less motion. Snow stays off until you turn it on.</p>
          ) : null}
        </div>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-cream/60">
          © {productConfig.seasonYear} Magical Hello. All rights reserved. Powered by{" "}
          <a href="https://www.iflipbrands.com" className="text-cream/90 underline" rel="noreferrer">
            iFlipBrands
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
