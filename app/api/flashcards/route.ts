import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { prisma } from "@/lib/db";
import { sm2, type Rating } from "@/lib/sm2";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { courseId, front, back, subSkill } = await req.json();
  const card = await prisma.flashcard.create({
    data: { courseId, front, back, subSkill },
  });
  return NextResponse.json({ card });
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;

  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get("courseId");

  const cards = await prisma.flashcard.findMany({
    where: {
      courseId: courseId ?? undefined,
      course: { userId },
      dueDate: { lte: new Date() },
    },
    orderBy: { dueDate: "asc" },
    take: 20,
  });

  return NextResponse.json({ cards });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { cardId, rating }: { cardId: string; rating: Rating } = await req.json();

  const card = await prisma.flashcard.findUnique({ where: { id: cardId } });
  if (!card) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = sm2(
    { easeFactor: card.easeFactor, interval: card.interval, reps: card.reps },
    rating
  ) as { easeFactor: number; interval: number; reps: number; dueDate: Date };

  await prisma.flashcard.update({
    where: { id: cardId },
    data: {
      easeFactor: updated.easeFactor,
      interval: updated.interval,
      reps: updated.reps,
      dueDate: updated.dueDate,
    },
  });

  return NextResponse.json({ ok: true });
}
