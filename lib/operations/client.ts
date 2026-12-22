import type { LicenseStatus } from "@/lib/operations/types";

async function send(url: string, body: object) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return response;
}

export function registerPreviewOrder(email: string, code: string) {
  return send("/api/orders", { email, code });
}

export function syncOrderDetails(input: { code: string; childFirstName?: string; deviceLabel?: string; activatedAt?: string }) {
  return send("/api/orders", input);
}

export async function readLicenseStatus(code: string): Promise<LicenseStatus | "unknown"> {
  const response = await fetch(`/api/licenses/status?code=${encodeURIComponent(code)}`);
  if (!response.ok) return "unknown";
  const body = (await response.json()) as { status?: LicenseStatus | "unknown" };
  return body.status ?? "unknown";
}
