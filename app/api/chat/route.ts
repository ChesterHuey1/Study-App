import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { deepseek, TUTOR_SYSTEM_PROMPT } from "@/lib/deepseek";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;

  const { courseId, sessionId, messages, topic, subSkill } = await req.json();

  const course = await prisma.course.findFirst({ where: { id: courseId, userId } });
  if (!course) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const systemPrompt = `${TUTOR_SYSTEM_PROMPT}

Course: ${course.name}
Current topic: ${topic}
Current sub-skill focus: ${subSkill ?? "general introduction"}`;

  const stream = await deepseek.chat.completions.create({
    model: "deepseek-chat",
    stream: true,
    temperature: 0.8,
    messages: [
      { role: "system", content: systemPrompt },
      ...messages,
    ],
  });

  const encoder = new TextEncoder();
  let fullContent = "";

  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content ?? "";
        if (delta) {
          fullContent += delta;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
        }
      }

      // Save session turn
      if (sessionId) {
        const existing = await prisma.studySession.findUnique({ where: { id: sessionId } });
        if (existing) {
          const msgs = JSON.parse(existing.messages);
          msgs.push({ role: "assistant", content: fullContent });
          await prisma.studySession.update({
            where: { id: sessionId },
            data: { messages: JSON.stringify(msgs), topic, subSkill },
          });
        }
      }

      controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
      controller.close();
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { courseId, topic, subSkill } = await req.json();
  const studySession = await prisma.studySession.create({
    data: { courseId, topic, subSkill, messages: "[]" },
  });
  return NextResponse.json({ sessionId: studySession.id });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { sessionId, userMessage } = await req.json();
  const existing = await prisma.studySession.findUnique({ where: { id: sessionId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const msgs = JSON.parse(existing.messages);
  msgs.push({ role: "user", content: userMessage });
  await prisma.studySession.update({
    where: { id: sessionId },
    data: { messages: JSON.stringify(msgs) },
  });

  return NextResponse.json({ ok: true });
}
