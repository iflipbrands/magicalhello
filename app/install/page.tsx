import type { Metadata } from "next";
import { InstallFlow } from "@/components/flow/install-flow";

export const metadata: Metadata = { title: "Install" };

export default function InstallPage() {
  return <InstallFlow />;
}
