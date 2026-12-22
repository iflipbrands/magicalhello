import { sessionTokenFromRequest, sessionTokenValid } from "@/lib/admin-session";

export function staffRequestAllowed(request: Request) {
  return sessionTokenValid(sessionTokenFromRequest(request));
}
