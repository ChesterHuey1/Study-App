import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { StudySessionClient } from "./StudySessionClient";

export default async function StudyPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/signin");
  const userId = (session.user as { id: string }).id;

  const course = await prisma.course.findFirst({
    where: { id: courseId, userId },
    include: { mastery: true },
  });
  if (!course) redirect("/dashboard");

  const topics: string[] = JSON.parse(course.topics);

  const subSkillsByTopic = await prisma.topicMastery.findMany({
    where: { courseId },
    orderBy: { score: "asc" },
  });

  return (
    <StudySessionClient
      courseId={courseId}
      courseName={course.name}
      topics={topics}
      mastery={JSON.parse(JSON.stringify(subSkillsByTopic))}
      lastSubSkill={course.lastSessionSubSkill ?? null}
    />
  );
}
