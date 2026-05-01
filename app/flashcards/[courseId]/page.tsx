import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { FlashcardsClient } from "./FlashcardsClient";

export default async function FlashcardsPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/signin");
  const userId = (session.user as { id: string }).id;

  const course = await prisma.course.findFirst({ where: { id: courseId, userId } });
  if (!course) redirect("/dashboard");

  const dueCards = await prisma.flashcard.findMany({
    where: { courseId, dueDate: { lte: new Date() } },
    orderBy: { dueDate: "asc" },
    take: 30,
  });

  return (
    <FlashcardsClient
      courseId={courseId}
      courseName={course.name}
      cards={JSON.parse(JSON.stringify(dueCards))}
    />
  );
}
