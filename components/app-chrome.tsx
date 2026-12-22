"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ServiceWorkerRegister } from "@/components/service-worker";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Snowfall } from "@/components/snowfall";

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const call = pathname === "/call";
  const waiting = pathname === "/waiting";
  const bare = call || waiting;

  return (
    <>
      {bare ? null : <Snowfall />}
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {bare ? null : <SiteHeader />}
      <div id="main" className={bare ? "relative z-10 min-h-dvh" : "relative z-10 flex-1"}>
        {children}
      </div>
      {bare ? null : <SiteFooter />}
      <ServiceWorkerRegister />
    </>
  );
}
