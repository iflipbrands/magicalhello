import { connection } from "next/server";
import { licenseStatus } from "@/lib/operations/store";

export async function GET(request: Request) {
  await connection();
  const code = new URL(request.url).searchParams.get("code")?.trim().toUpperCase() ?? "";
  if (!code) return Response.json({ status: "unknown" });
  const status = await licenseStatus(code);
  return Response.json({ status });
}
