import { staffRequestAllowed } from "@/lib/operations/guard";
import { reissueLicense, revokeLicense } from "@/lib/operations/store";

export async function POST(request: Request) {
  if (!staffRequestAllowed(request)) {
    return Response.json({ error: "Staff access is not open." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as {
    action?: "revoke" | "reissue";
    licenseId?: string;
    reason?: string;
  } | null;
  const reason = body?.reason?.trim() ?? "";
  if (!body?.licenseId || reason.length < 3) {
    return Response.json({ error: "Add a short reason before changing a license." }, { status: 400 });
  }
  const result = body.action === "reissue" ? await reissueLicense(body.licenseId, reason) : await revokeLicense(body.licenseId, reason);
  if ("error" in result) return Response.json(result, { status: 409 });
  return Response.json(result);
}
