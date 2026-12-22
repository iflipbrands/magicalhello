import { connection } from "next/server";
import { staffRequestAllowed } from "@/lib/operations/guard";
import { listOperations } from "@/lib/operations/store";

export async function GET(request: Request) {
  await connection();
  if (!staffRequestAllowed(request)) {
    return Response.json({ error: "Staff access is not open." }, { status: 401 });
  }
  return Response.json(await listOperations());
}
