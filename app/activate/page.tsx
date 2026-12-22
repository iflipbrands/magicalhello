import type { Metadata } from "next";
import { ActivateFlow } from "@/components/flow/activate-flow";

export const metadata: Metadata = { title: "Activate" };

export default function ActivatePage() {
  return <ActivateFlow />;
}
