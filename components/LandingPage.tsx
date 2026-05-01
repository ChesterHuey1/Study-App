"use client";
import Link from "next/link";
import { TeacherAvatar } from "./avatar/TeacherAvatar";

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      {/* Nav */}
      <nav className="flex items-center justify-between px-10 py-5" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--teal)" }}>
            <span className="text-white font-bold text-sm">S</span>
          </div>
          <span className="font-semibold text-base" style={{ color: "var(--text)" }}>Study</span>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/signin" className="text-sm font-medium" style={{ color: "var(--text-muted)" }}>
            Sign in
          </Link>
          <Link
            href="/signup"
            className="text-sm font-semibold px-4 py-2 rounded-lg text-white"
            style={{ background: "var(--teal)" }}
          >
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <div className="flex flex-col items-center justify-center flex-1 px-6 py-20 text-center">
        <div className="mb-8">
          <TeacherAvatar state="idle" />
        </div>

        <h1 className="text-5xl font-bold tracking-tight mb-4 max-w-2xl" style={{ color: "var(--text)" }}>
          Use your syllabus to get useful help fast
        </h1>
        <p className="text-lg max-w-xl mb-10" style={{ color: "var(--text-muted)", lineHeight: "1.7" }}>
          Drop in your syllabus and pull out the course structure instantly. Add dates to your calendar, build a study plan, or jump into a focused session.
        </p>

        <div className="flex items-center gap-4">
          <Link
            href="/signup"
            className="px-7 py-3 rounded-xl text-white font-semibold text-base"
            style={{ background: "var(--teal)" }}
          >
            Start for free
          </Link>
          <Link
            href="/signin"
            className="px-7 py-3 rounded-xl text-sm font-semibold"
            style={{ border: "1px solid var(--border-dark)", color: "var(--text)" }}
          >
            Sign in
          </Link>
        </div>
      </div>

      {/* Feature strip */}
      <div style={{ borderTop: "1px solid var(--border)", background: "var(--bg-subtle)" }} className="py-16 px-10">
        <div className="max-w-4xl mx-auto grid grid-cols-3 gap-10">
          {[
            {
              label: "Syllabus Intelligence",
              body: "Upload a PDF, image, or paste text. Every deadline, exam, and assignment is pulled out and placed on your calendar immediately.",
            },
            {
              label: "Spaced Repetition",
              body: "Wrong answers become flashcards automatically. Reviews are scheduled at the exact moments they help you remember most.",
            },
            {
              label: "Socratic Tutoring",
              body: "Your AI tutor never just gives the answer. It guides you to figure it out — building the kind of understanding that lasts.",
            },
          ].map((f) => (
            <div key={f.label}>
              <h3 className="font-semibold text-base mb-2" style={{ color: "var(--text)" }}>
                {f.label}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {f.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
