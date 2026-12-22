import type { Metadata } from "next";
import { Suspense } from "react";
import { WaitingRoom } from "@/components/flow/waiting-room";

export const metadata: Metadata = { title: "Waiting for Santa" };

export default function WaitingPage() {
  return (
    <Suspense fallback={<p className="bg-pine-deep px-5 py-20 text-center text-cream">Opening the waiting room…</p>}>
      <WaitingRoom />
    </Suspense>
  );
}
