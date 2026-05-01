"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { TeacherAvatar } from "@/components/avatar/TeacherAvatar";
import { SyllabusUpload } from "@/components/SyllabusUpload";

interface Event {
  id: string;
  title: string;
  type: string;
  date: string;
}

interface MasteryEntry {
  topic: string;
  subSkill: string;
  score: number;
}

interface Course {
  id: string;
  name: string;
  instructor?: string;
  term?: string;
  topics: string;
  lastSessionSubSkill?: string;
  events: Event[];
  mastery: MasteryEntry[];
  _count: { flashcards: number; sessions: number };
}

interface Props {
  courses: Course[];
  dueFlashcards: number;
  userName: string;
}

function avgMastery(mastery: MasteryEntry[]): number {
  if (!mastery.length) return 0;
  return Math.round(mastery.reduce((s, m) => s + m.score, 0) / mastery.length);
}

function daysUntil(dateStr: string): number {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function eventTypeColor(type: string) {
  if (type === "exam") return "var(--red)";
  if (type === "assignment") return "var(--orange)";
  return "var(--blue)";
}

function eventTypeBg(type: string) {
  if (type === "exam") return "var(--red-light)";
  if (type === "assignment") return "var(--orange-light)";
  return "var(--blue-light)";
}

export function DashboardClient({ courses, dueFlashcards, userName }: Props) {
  const router = useRouter();
  const [activeCourseId, setActiveCourseId] = useState<string | null>(
    courses[0]?.id ?? null
  );
  const [showUpload, setShowUpload] = useState(false);

  const activeCourse = courses.find((c) => c.id === activeCourseId) ?? null;
  const mastery = activeCourse ? avgMastery(activeCourse.mastery) : 0;
  const nextEvent = activeCourse?.events[0] ?? null;
  const topics: string[] = activeCourse ? JSON.parse(activeCourse.topics) : [];

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  })();

  const cta = (() => {
    if (!activeCourse) return null;
    if (dueFlashcards > 0) return { label: `Review ${dueFlashcards} due flashcard${dueFlashcards > 1 ? "s" : ""}`, href: `/flashcards/${activeCourse.id}`, accent: "var(--orange)" };
    if (nextEvent && daysUntil(nextEvent.date) <= 7) return { label: `Study for: ${nextEvent.title}`, href: `/study/${activeCourse.id}`, accent: "var(--teal)" };
    return { label: "Start a study session", href: `/study/${activeCourse.id}`, accent: "var(--teal)" };
  })();

  if (showUpload) {
    return (
      <div className="min-h-screen" style={{ background: "var(--bg-subtle)" }}>
        <TopBar userName={userName} onSignOut={() => signOut({ callbackUrl: "/" })} />
        <div className="max-w-2xl mx-auto py-12 px-6">
          <button
            onClick={() => setShowUpload(false)}
            className="text-sm mb-6"
            style={{ color: "var(--text-muted)" }}
          >
            Back to dashboard
          </button>
          <SyllabusUpload
            onComplete={() => {
              setShowUpload(false);
              router.refresh();
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      <TopBar userName={userName} onSignOut={() => signOut({ callbackUrl: "/" })} />

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside
          className="w-56 flex-shrink-0 flex flex-col py-6 px-4 gap-1"
          style={{ borderRight: "1px solid var(--border)", background: "var(--bg-subtle)" }}
        >
          <p className="text-xs font-semibold uppercase tracking-wider mb-2 px-2" style={{ color: "var(--text-muted)" }}>
            Courses
          </p>
          {courses.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCourseId(c.id)}
              className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors"
              style={{
                background: activeCourseId === c.id ? "var(--teal-light)" : "transparent",
                color: activeCourseId === c.id ? "var(--teal-dark)" : "var(--text)",
              }}
            >
              {c.name}
            </button>
          ))}
          <button
            onClick={() => setShowUpload(true)}
            className="w-full text-left px-3 py-2 rounded-lg text-sm mt-2"
            style={{ color: "var(--teal)", border: "1px dashed var(--teal-light)" }}
          >
            Add course
          </button>

          {dueFlashcards > 0 && (
            <div className="mt-auto">
              <Link
                href={activeCourse ? `/flashcards/${activeCourse.id}` : "#"}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-center"
                style={{ background: "var(--orange-light)", color: "var(--orange)" }}
              >
                {dueFlashcards} card{dueFlashcards > 1 ? "s" : ""} due
              </Link>
            </div>
          )}
        </aside>

        {/* Main */}
        <main className="flex-1 p-10 max-w-4xl">
          {!activeCourse ? (
            <EmptyState onUpload={() => setShowUpload(true)} />
          ) : (
            <>
              {/* Header row */}
              <div className="flex items-start justify-between mb-10">
                <div>
                  <p className="text-sm mb-1" style={{ color: "var(--text-muted)" }}>{greeting}</p>
                  <h1 className="text-3xl font-bold" style={{ color: "var(--text)" }}>
                    {activeCourse.name}
                  </h1>
                  {activeCourse.term && (
                    <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>{activeCourse.term}</p>
                  )}
                </div>
                <TeacherAvatar state={cta ? "idle" : "idle"} />
              </div>

              {/* Primary CTA */}
              {cta && (
                <Link
                  href={cta.href}
                  className="block w-full py-4 px-6 rounded-xl text-white font-semibold text-base mb-8 text-center"
                  style={{ background: cta.accent }}
                >
                  {cta.label}
                </Link>
              )}

              <div className="grid grid-cols-2 gap-6">
                {/* Upcoming */}
                <div className="rounded-xl p-5" style={{ border: "1px solid var(--border)" }}>
                  <h2 className="text-sm font-semibold mb-4" style={{ color: "var(--text)" }}>
                    Coming up
                  </h2>
                  {activeCourse.events.length === 0 ? (
                    <p className="text-sm" style={{ color: "var(--text-muted)" }}>No upcoming deadlines.</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {activeCourse.events.map((ev) => (
                        <div key={ev.id} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className="text-xs px-2 py-0.5 rounded-full font-medium"
                              style={{ background: eventTypeBg(ev.type), color: eventTypeColor(ev.type) }}
                            >
                              {ev.type}
                            </span>
                            <span className="text-sm" style={{ color: "var(--text)" }}>{ev.title}</span>
                          </div>
                          <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                            {daysUntil(ev.date) === 0 ? "Today" : daysUntil(ev.date) === 1 ? "Tomorrow" : `${daysUntil(ev.date)}d`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Mastery */}
                <div className="rounded-xl p-5" style={{ border: "1px solid var(--border)" }}>
                  <h2 className="text-sm font-semibold mb-4" style={{ color: "var(--text)" }}>
                    Mastery
                  </h2>
                  {topics.length === 0 ? (
                    <p className="text-sm" style={{ color: "var(--text-muted)" }}>No topics found yet.</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {topics.slice(0, 5).map((topic) => {
                        const topicMastery = activeCourse.mastery
                          .filter((m) => m.topic === topic);
                        const score = topicMastery.length
                          ? Math.round(topicMastery.reduce((s, m) => s + m.score, 0) / topicMastery.length)
                          : 0;
                        return (
                          <div key={topic}>
                            <div className="flex justify-between text-xs mb-1" style={{ color: "var(--text-muted)" }}>
                              <span className="truncate max-w-[140px]">{topic}</span>
                              <span>{score}%</span>
                            </div>
                            <div className="h-1.5 rounded-full" style={{ background: "var(--border)" }}>
                              <div
                                className="h-1.5 rounded-full transition-all"
                                style={{ width: `${score}%`, background: "var(--teal)" }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Session + flashcard stats */}
              <div className="flex gap-4 mt-6">
                <Link
                  href={`/study/${activeCourse.id}`}
                  className="flex-1 rounded-xl p-5 text-sm font-medium"
                  style={{ border: "1px solid var(--border)", color: "var(--text)" }}
                >
                  <span className="block text-2xl font-bold mb-1" style={{ color: "var(--teal)" }}>
                    {activeCourse._count.sessions}
                  </span>
                  study sessions
                </Link>
                <Link
                  href={`/flashcards/${activeCourse.id}`}
                  className="flex-1 rounded-xl p-5 text-sm font-medium"
                  style={{ border: "1px solid var(--border)", color: "var(--text)" }}
                >
                  <span className="block text-2xl font-bold mb-1" style={{ color: "var(--blue)" }}>
                    {activeCourse._count.flashcards}
                  </span>
                  flashcards
                </Link>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function TopBar({ userName, onSignOut }: { userName: string; onSignOut: () => void }) {
  return (
    <header
      className="flex items-center justify-between px-8 py-4"
      style={{ borderBottom: "1px solid var(--border)" }}
    >
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "var(--teal)" }}>
          <span className="text-white font-bold text-xs">S</span>
        </div>
        <span className="font-semibold text-sm" style={{ color: "var(--text)" }}>Study</span>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm" style={{ color: "var(--text-muted)" }}>{userName}</span>
        <button
          onClick={onSignOut}
          className="text-sm"
          style={{ color: "var(--text-muted)" }}
        >
          Sign out
        </button>
      </div>
    </header>
  );
}

function EmptyState({ onUpload }: { onUpload: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-80 text-center">
      <TeacherAvatar state="idle" />
      <h2 className="text-xl font-semibold mt-6 mb-2" style={{ color: "var(--text)" }}>
        No courses yet
      </h2>
      <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
        Add your first course by uploading a syllabus.
      </p>
      <button
        onClick={onUpload}
        className="px-5 py-2.5 rounded-lg text-white text-sm font-semibold"
        style={{ background: "var(--teal)" }}
      >
        Upload syllabus
      </button>
    </div>
  );
}
