import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { courseId, topic, subSkill, delta } = await req.json();

  const existing = await prisma.topicMastery.findUnique({
    where: { courseId_topic_subSkill: { courseId, topic, subSkill } },
  });

  const currentScore = existing?.score ?? 0;
  const newScore = Math.min(100, Math.max(0, currentScore + delta));

  await prisma.topicMastery.upsert({
    where: { courseId_topic_subSkill: { courseId, topic, subSkill } },
    create: { courseId, topic, subSkill, score: newScore },
    update: { score: newScore, lastUpdated: new Date() },
  });

  return NextResponse.json({ score: newScore });
}
