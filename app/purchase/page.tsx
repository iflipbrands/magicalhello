import type { Metadata } from "next";
import { PurchaseFlow } from "@/components/flow/purchase-flow";

export const metadata: Metadata = { title: "Basic details" };

export default function PurchasePage() {
  return <PurchaseFlow />;
}
