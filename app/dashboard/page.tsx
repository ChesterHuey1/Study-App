import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DashboardClient } from "./DashboardClient";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/signin");
  const userId = (session.user as { id: string }).id;

  const courses = await prisma.course.findMany({
    where: { userId },
    include: {
      events: {
        where: { done: false, date: { gte: new Date() } },
        orderBy: { date: "asc" },
        take: 5,
      },
      mastery: true,
      _count: { select: { flashcards: true, sessions: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const dueFlashcards = await prisma.flashcard.count({
    where: {
      course: { userId },
      dueDate: { lte: new Date() },
    },
  });

  return (
    <DashboardClient
      courses={JSON.parse(JSON.stringify(courses))}
      dueFlashcards={dueFlashcards}
      userName={session.user.name ?? session.user.email ?? ""}
    />
  );
}
