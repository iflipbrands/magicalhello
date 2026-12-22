import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const variants = {
  primary: "bg-red text-cream hover:bg-red-deep",
  secondary: "bg-paper text-ink ring-1 ring-ink/15 hover:bg-cream-deep",
  pine: "bg-pine text-cream hover:bg-pine-soft",
  light: "bg-cream text-red hover:bg-paper",
  ghost: "bg-transparent text-cream ring-1 ring-cream/30 hover:bg-white/10",
} as const;

const sizes = {
  regular: "min-h-12 px-6 py-3 text-[0.82rem]",
  large: "min-h-[3.4rem] px-9 py-4 text-base",
} as const;

const base =
  "inline-flex items-center justify-center rounded-full text-center font-semibold uppercase tracking-[0.14em] shadow-[0_10px_24px_rgba(44,24,16,0.08)] transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none";

type Variant = keyof typeof variants;
type Size = keyof typeof sizes;

type Common = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
};

type LinkButton = Common & { href: string };
type NativeButton = Common & {
  href?: undefined;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: () => void;
};

function isLinkButton(props: LinkButton | NativeButton): props is LinkButton {
  return typeof props.href === "string";
}

export function Button(props: LinkButton | NativeButton) {
  const className = cn(base, sizes[props.size ?? "regular"], variants[props.variant ?? "primary"], props.className);
  if (isLinkButton(props)) {
    return (
      <Link href={props.href} className={className}>
        {props.children}
      </Link>
    );
  }
  return (
    <button type={props.type ?? "button"} className={className} disabled={props.disabled} onClick={props.onClick}>
      {props.children}
    </button>
  );
}
