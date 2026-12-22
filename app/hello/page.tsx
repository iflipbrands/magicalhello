import type { Metadata } from "next";
import { HelloFlow } from "@/components/flow/hello-flow";

export const metadata: Metadata = { title: "Talk to Santa" };

export default function HelloPage() {
  return <HelloFlow />;
}
