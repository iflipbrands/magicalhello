import type { Metadata } from "next";
import { RescheduleFlow } from "@/components/flow/reschedule-flow";

export const metadata: Metadata = { title: "Reschedule" };

export default function ReschedulePage() {
  return <RescheduleFlow />;
}
