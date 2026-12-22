import type { Metadata } from "next";
import { CallProblem } from "@/components/flow/call-problem";

export const metadata: Metadata = { title: "Call problem" };

export default function CallProblemPage() {
  return <CallProblem />;
}
