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

  return (
    <>
      {call ? null : <Snowfall />}
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {call ? null : <SiteHeader />}
      <div id="main" className={call ? "relative z-10 min-h-dvh" : "relative z-10 flex-1"}>
        {children}
      </div>
      {call ? null : <SiteFooter />}
      <ServiceWorkerRegister />
    </>
  );
}
