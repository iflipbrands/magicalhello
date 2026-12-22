import { redirect } from "next/navigation";

export default async function ActivatePage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const checkout = (await searchParams).checkout?.trim();
  redirect(checkout ? `/waiting?checkout=${encodeURIComponent(checkout)}` : "/waiting");
}
