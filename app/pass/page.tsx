import type { Metadata } from "next";
import { PassReady } from "@/components/flow/pass-ready";

export const metadata: Metadata = { title: "Your Santa Pass" };

export default function PassPage() {
  return <PassReady />;
}
