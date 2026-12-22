import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "With Santa" };

export default function CallPage() {
  redirect("/waiting");
}
