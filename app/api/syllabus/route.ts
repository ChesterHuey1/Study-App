import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { deepseek, SYLLABUS_SYSTEM_PROMPT } from "@/lib/deepseek";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;

  const formData = await req.formData();
  const text = formData.get("text") as string | null;
  const file = formData.get("file") as File | null;

  let syllabusText = text ?? "";

  if (file && !text) {
    // For PDF files, extract text server-side via dynamic import
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pdfModule = await import("pdf-parse") as any;
      const pdfParse = pdfModule.default ?? pdfModule;
      const parsed = await pdfParse(buffer);
      syllabusText = parsed.text;
    } catch {
      return NextResponse.json({ error: "Could not read PDF. Try pasting the text instead." }, { status: 422 });
    }
  }

  if (!syllabusText.trim()) {
    return NextResponse.json({ error: "No syllabus content found." }, { status: 400 });
  }

  const completion = await deepseek.chat.completions.create({
    model: "deepseek-chat",
    messages: [
      { role: "system", content: SYLLABUS_SYSTEM_PROMPT },
      { role: "user", content: syllabusText.slice(0, 12000) },
    ],
    temperature: 0.1,
  });

  let parsed: {
    courseName: string;
    instructor?: string;
    term?: string;
    topics: string[];
    events: { title: string; type: string; date?: string }[];
  };

  try {
    parsed = JSON.parse(completion.choices[0].message.content ?? "{}");
  } catch {
    return NextResponse.json({ error: "Could not parse syllabus. Try pasting the text." }, { status: 422 });
  }

  return NextResponse.json({ draft: parsed, syllabusText: syllabusText.slice(0, 5000) });
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as { id: string }).id;

  const body = await req.json();
  const { draft, syllabusText } = body;

  const course = await prisma.course.create({
    data: {
      userId,
      name: draft.courseName,
      instructor: draft.instructor ?? null,
      term: draft.term ?? null,
      syllabusRaw: syllabusText ?? null,
      topics: JSON.stringify(draft.topics ?? []),
      events: {
        create: (draft.events ?? [])
          .filter((e: { date?: string }) => e.date)
          .map((e: { title: string; type: string; date: string }) => ({
            title: e.title,
            type: e.type,
            date: new Date(e.date),
          })),
      },
    },
    include: { events: true },
  });

  return NextResponse.json({ course });
}
