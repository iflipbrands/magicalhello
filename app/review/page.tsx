import type { Metadata } from "next";
import { ReviewFlow } from "@/components/flow/review-flow";

export const metadata: Metadata = { title: "Review" };

export default function ReviewPage() {
  return <ReviewFlow />;
}
