import { peekGiftCard } from "@/lib/operations/store";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { giftCode?: string } | null;
  const giftCode = body?.giftCode?.trim() ?? "";
  if (giftCode.length < 6) {
    return Response.json({ error: "Enter the gift card code." }, { status: 400 });
  }
  if (giftCode.toUpperCase().startsWith("HELLO-")) {
    return Response.json({ error: "That is a Santa Pass code. Enter a gift card code here." }, { status: 400 });
  }
  const result = await peekGiftCard(giftCode);
  if ("error" in result) return Response.json(result, { status: 409 });
  return Response.json(result);
}
