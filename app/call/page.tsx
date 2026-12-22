import type { Metadata } from "next";
import { CallScreen } from "@/components/flow/call-screen";

export const metadata: Metadata = { title: "With Santa" };

export default function CallPage() {
  return <CallScreen />;
}
