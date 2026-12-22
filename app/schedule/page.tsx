import type { Metadata } from "next";
import { ScheduleFlow } from "@/components/flow/schedule-flow";

export const metadata: Metadata = { title: "Schedule a call" };

export default function SchedulePage() {
  return <ScheduleFlow />;
}
