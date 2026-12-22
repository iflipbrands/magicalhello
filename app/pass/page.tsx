import { redirect } from "next/navigation";

export default async function PassPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const checkout = (await searchParams).checkout?.trim();
  redirect(checkout ? `/waiting?checkout=${encodeURIComponent(checkout)}` : "/waiting");
}
