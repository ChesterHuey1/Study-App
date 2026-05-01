"use client";
import { useState, useRef } from "react";

interface ParsedDraft {
  courseName: string;
  instructor?: string;
  term?: string;
  topics: string[];
  events: { title: string; type: string; date?: string }[];
}

interface Props {
  onComplete: () => void;
}

export function SyllabusUpload({ onComplete }: Props) {
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<ParsedDraft | null>(null);
  const [syllabusText, setSyllabusText] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setLoading(true);
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/syllabus", { method: "POST", body: fd });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error); return; }
    setDraft(data.draft);
    setSyllabusText(data.syllabusText);
  }

  async function handleText() {
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    const fd = new FormData();
    fd.append("text", text);
    const res = await fetch("/api/syllabus", { method: "POST", body: fd });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error); return; }
    setDraft(data.draft);
    setSyllabusText(data.syllabusText);
  }

  async function handleConfirm() {
    if (!draft) return;
    setSaving(true);
    const res = await fetch("/api/syllabus", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft, syllabusText }),
    });
    setSaving(false);
    if (res.ok) onComplete();
  }

  if (draft) {
    return (
      <div>
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>
            Draft generated
          </p>
          <h2 className="text-2xl font-bold" style={{ color: "var(--text)" }}>Check what I found</h2>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Review and edit anything before saving.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <Field label="Course name" value={draft.courseName} onChange={(v) => setDraft({ ...draft, courseName: v })} />
          <Field label="Instructor" value={draft.instructor ?? ""} onChange={(v) => setDraft({ ...draft, instructor: v })} />
          <Field label="Term" value={draft.term ?? ""} onChange={(v) => setDraft({ ...draft, term: v })} />

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--text)" }}>Topics ({draft.topics.length})</label>
            <div className="flex flex-wrap gap-2">
              {draft.topics.map((t, i) => (
                <span key={i} className="text-xs px-2.5 py-1 rounded-full" style={{ background: "var(--teal-light)", color: "var(--teal-dark)" }}>
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--text)" }}>Events ({draft.events.length})</label>
            <div className="rounded-xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
              {draft.events.slice(0, 8).map((ev, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-4 py-2.5 text-sm"
                  style={{ borderBottom: i < Math.min(draft.events.length, 8) - 1 ? "1px solid var(--border)" : "none" }}
                >
                  <span style={{ color: "var(--text)" }}>{ev.title}</span>
                  <div className="flex items-center gap-3">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: ev.type === "exam" ? "var(--red-light)" : "var(--orange-light)", color: ev.type === "exam" ? "var(--red)" : "var(--orange)" }}
                    >
                      {ev.type}
                    </span>
                    <span style={{ color: "var(--text-muted)" }}>{ev.date ?? "No date"}</span>
                  </div>
                </div>
              ))}
              {draft.events.length > 8 && (
                <div className="px-4 py-2 text-xs" style={{ color: "var(--text-muted)" }}>
                  +{draft.events.length - 8} more events
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button
            onClick={handleConfirm}
            disabled={saving}
            className="px-6 py-2.5 rounded-lg text-white text-sm font-semibold"
            style={{ background: saving ? "var(--teal-dark)" : "var(--teal)", opacity: saving ? 0.7 : 1 }}
          >
            {saving ? "Saving..." : "Looks good, save it"}
          </button>
          <button
            onClick={() => { setDraft(null); setText(""); }}
            className="px-6 py-2.5 rounded-lg text-sm font-medium"
            style={{ border: "1px solid var(--border-dark)", color: "var(--text)" }}
          >
            Start over
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-1" style={{ color: "var(--text)" }}>Add a course</h2>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Upload your syllabus as a PDF or paste the text below.
        </p>
      </div>

      {/* Drop zone */}
      <div
        className="w-full rounded-xl flex flex-col items-center justify-center py-12 mb-4 transition-colors cursor-pointer"
        style={{
          border: `2px dashed ${dragOver ? "var(--teal)" : "var(--border-dark)"}`,
          background: dragOver ? "var(--teal-light)" : "var(--bg-subtle)",
        }}
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const f = e.dataTransfer.files[0];
          if (f) handleFile(f);
        }}
      >
        <input ref={fileRef} type="file" accept=".pdf,.txt" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
        <p className="text-sm font-medium mb-1" style={{ color: "var(--text)" }}>
          {loading ? "Processing..." : "Drop PDF here or click to upload"}
        </p>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>PDF or plain text</p>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
        <span className="text-xs" style={{ color: "var(--text-muted)" }}>or paste text</span>
        <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste your syllabus text here..."
        rows={6}
        className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none"
        style={{ border: "1px solid var(--border-dark)", background: "var(--bg)", color: "var(--text)" }}
      />

      {error && (
        <p className="text-sm mt-3 px-3 py-2 rounded-lg" style={{ background: "var(--red-light)", color: "var(--red)" }}>
          {error}
        </p>
      )}

      <button
        onClick={handleText}
        disabled={!text.trim() || loading}
        className="mt-4 px-6 py-2.5 rounded-lg text-white text-sm font-semibold disabled:opacity-40"
        style={{ background: "var(--teal)" }}
      >
        {loading ? "Processing..." : "Process text"}
      </button>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text)" }}>{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
        style={{ border: "1px solid var(--border-dark)", background: "var(--bg)", color: "var(--text)" }}
      />
    </div>
  );
}
