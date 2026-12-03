import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conversations = await prisma.chatConversation.findMany({
    orderBy: { lastMessageAt: "desc" },
    take: 50,
  });

  const totalUnread = conversations.reduce(
    (sum, c) => sum + (c.unreadAdmin || 0),
    0
  );

  return NextResponse.json({ conversations, totalUnread });
}
