import type { Metadata } from "next";
import { PayFlow } from "@/components/flow/pay-flow";

export const metadata: Metadata = { title: "Payment" };

export default function PayPage() {
  return <PayFlow />;
}
