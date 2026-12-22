import type { Metadata } from "next";
import { WaitingRoom } from "@/components/flow/waiting-room";

export const metadata: Metadata = { title: "Waiting room" };

export default function WaitingPage() {
  return <WaitingRoom />;
}
