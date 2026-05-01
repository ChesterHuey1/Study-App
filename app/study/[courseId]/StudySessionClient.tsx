"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import { TeacherAvatar, type AvatarState } from "@/components/avatar/TeacherAvatar";

interface MasteryEntry { topic: string; subSkill: string; score: number; }
interface Props {
  courseId: string;
  courseName: string;
  topics: string[];
  mastery: MasteryEntry[];
  lastSubSkill: string | null;
}
interface Message { role: "user" | "assistant"; content: string; }
interface Choice { label: string; description: string; }

function parseResponse(raw: string): { message: string; choices: Choice[] } {
  const marker = raw.indexOf("\nOPTIONS:");
  if (marker === -1) return { message: raw.trim(), choices: [] };

  const message = raw.slice(0, marker).trim();
  const optionsBlock = raw.slice(marker + "\nOPTIONS:".length).trim();
  const choices: Choice[] = [];

  for (const line of optionsBlock.split("\n")) {
    const trimmed = line.replace(/^[-•]\s*/, "").trim();
    const colon = trimmed.indexOf(":");
    if (colon > 0 && colon < 60) {
      const label = trimmed.slice(0, colon).trim();
      const description = trimmed.slice(colon + 1).trim();
      if (label && description) choices.push({ label, description });
    }
  }

  return { message, choices };
}

export function StudySessionClient({
  courseId, courseName, topics, mastery, lastSubSkill,
}: Props) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [avatarState, setAvatarState] = useState<AvatarState>("idle");
  const [displayMessage, setDisplayMessage] = useState("");
  const [streamingRaw, setStreamingRaw] = useState("");
  const [choices, setChoices] = useState<Choice[]>([]);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState(topics[0] ?? "");
  const [selectedSubSkill, setSelectedSubSkill] = useState(lastSubSkill ?? "");
  const [started, setStarted] = useState(false);
  const [subSkillProgress, setSubSkillProgress] = useState(0);
  const [correctStreak, setCorrectStreak] = useState(0);
  const [freeInputVal, setFreeInputVal] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  async function startSession() {
    setStarted(true);
    setAvatarState("thinking");

    const res = await fetch("/api/chat", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, topic: selectedTopic, subSkill: selectedSubSkill }),
    });
    const data = await res.json();
    const sid = data.sessionId;
    setSessionId(sid);

    await sendMessage(
      `Let's start with ${selectedTopic}${selectedSubSkill ? ` — focusing on ${selectedSubSkill}` : ""}. Give me an opening Socratic question with choices.`,
      sid,
      [],
    );
  }

  async function sendMessage(userContent: string, sid: string, prevMessages: Message[]) {
    const userMsg: Message = { role: "user", content: userContent };
    const updatedMessages = [...prevMessages, userMsg];
    setMessages(updatedMessages);
    setChoices([]);
    setSelectedChoice(null);
    setAvatarState("thinking");
    setStreamingRaw("");
    setDisplayMessage("");

    // Save user turn
    await fetch("/api/chat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: sid, userMessage: userContent }),
    });

    abortRef.current = new AbortController();
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId, sessionId: sid,
        messages: updatedMessages,
        topic: selectedTopic, subSkill: selectedSubSkill,
      }),
      signal: abortRef.current.signal,
    });

    setAvatarState("speaking");
    let accumulated = "";

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const text = decoder.decode(value);
      for (const line of text.split("\n")) {
        if (!line.startsWith("data: ")) continue;
        const payload = line.slice(6).trim();
        if (payload === "[DONE]") break;
        try {
          const { delta } = JSON.parse(payload);
          if (delta) {
            accumulated += delta;
            setStreamingRaw(accumulated);
            // Show prose while streaming, hide OPTIONS block
            const optMarker = accumulated.indexOf("\nOPTIONS:");
            setDisplayMessage(optMarker === -1 ? accumulated : accumulated.slice(0, optMarker));
          }
        } catch {}
      }
    }

    const assistantMsg: Message = { role: "assistant", content: accumulated };
    const finalMessages = [...updatedMessages, assistantMsg];
    setMessages(finalMessages);
    setStreamingRaw("");

    const { message, choices: parsed } = parseResponse(accumulated);
    setDisplayMessage(message);
    setChoices(parsed);
    setAvatarState("idle");

    // Mastery scoring
    const isCorrect =
      accumulated.toLowerCase().includes("exactly") ||
      accumulated.toLowerCase().includes("that's right") ||
      accumulated.toLowerCase().includes("spot on") ||
      accumulated.toLowerCase().includes("you got it");

    if (isCorrect) {
      setCorrectStreak((s) => s + 1);
      setSubSkillProgress((p) => Math.min(100, p + 12));
      if (selectedSubSkill) {
        fetch("/api/mastery", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseId, topic: selectedTopic,
            subSkill: selectedSubSkill || "general", delta: 10,
          }),
        });
      }
      setAvatarState("celebrating");
      setTimeout(() => setAvatarState("idle"), 2000);
    }
  }

  async function handleChoiceClick(choice: Choice) {
    if (!sessionId || avatarState === "thinking") return;
    setSelectedChoice(choice.label);
    // Short delay so user sees their selection before the screen transitions
    await new Promise((r) => setTimeout(r, 200));
    await sendMessage(`${choice.label}: ${choice.description}`, sessionId, messages);
  }

  async function handleFreeSubmit() {
    if (!sessionId || !freeInputVal.trim() || avatarState === "thinking") return;
    const val = freeInputVal.trim();
    setFreeInputVal("");
    await sendMessage(val, sessionId, messages);
  }

  // ── Pre-session topic picker ──────────────────────────────────────────────
  if (!started) {
    return (
      <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
        <header
          className="flex items-center justify-between px-8 py-4"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <Link href="/dashboard" className="text-sm" style={{ color: "var(--text-muted)" }}>
            Dashboard
          </Link>
          <span className="font-semibold text-sm" style={{ color: "var(--text)" }}>{courseName}</span>
          <div />
        </header>

        <div className="flex-1 flex items-center justify-center">
          <div className="max-w-lg w-full px-6">
            <div className="flex flex-col items-center mb-10">
              <TeacherAvatar state="idle" />
              <h1 className="text-2xl font-bold mt-4 mb-2 text-center" style={{ color: "var(--text)" }}>
                What are we studying today?
              </h1>
              <p className="text-sm text-center" style={{ color: "var(--text-muted)" }}>
                Pick a topic and dive right in.
              </p>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium mb-2" style={{ color: "var(--text)" }}>Topic</label>
              <div className="flex flex-wrap gap-2">
                {topics.map((t) => (
                  <button
                    key={t}
                    onClick={() => setSelectedTopic(t)}
                    className="px-3 py-1.5 rounded-lg text-sm font-medium"
                    style={{
                      background: selectedTopic === t ? "var(--teal)" : "var(--bg-subtle)",
                      color: selectedTopic === t ? "white" : "var(--text)",
                      border: `1px solid ${selectedTopic === t ? "var(--teal)" : "var(--border)"}`,
                    }}
                  >
                    {t}
                  </button>
                ))}
                {topics.length === 0 && (
                  <input
                    type="text"
                    value={selectedTopic}
                    onChange={(e) => setSelectedTopic(e.target.value)}
                    placeholder="Enter a topic..."
                    className="px-3 py-2 rounded-lg text-sm outline-none w-full"
                    style={{ border: "1px solid var(--border-dark)", background: "var(--bg)", color: "var(--text)" }}
                  />
                )}
              </div>
            </div>

            <div className="mb-8">
              <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text)" }}>
                Focus on <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(optional)</span>
              </label>
              <input
                type="text"
                value={selectedSubSkill}
                onChange={(e) => setSelectedSubSkill(e.target.value)}
                placeholder="e.g. memory tradeoffs, cycle handling..."
                className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
                style={{ border: "1px solid var(--border-dark)", background: "var(--bg)", color: "var(--text)" }}
              />
            </div>

            <button
              onClick={startSession}
              disabled={!selectedTopic}
              className="w-full py-3 rounded-xl text-white font-semibold disabled:opacity-40"
              style={{ background: "var(--teal)" }}
            >
              Start session
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Active session ────────────────────────────────────────────────────────
  const isStreaming = streamingRaw.length > 0;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      {/* Header */}
      <header
        className="flex items-center justify-between px-8 py-3 flex-shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <Link href="/dashboard" className="text-sm" style={{ color: "var(--text-muted)" }}>
          Dashboard
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium" style={{ color: "var(--text)" }}>{selectedTopic}</span>
          {selectedSubSkill && (
            <span className="text-xs px-2 py-0.5 rounded-full"
              style={{ background: "var(--teal-light)", color: "var(--teal-dark)" }}>
              {selectedSubSkill}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="w-28 h-1.5 rounded-full" style={{ background: "var(--border)" }}>
            <div className="h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${subSkillProgress}%`, background: "var(--teal)" }} />
          </div>
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>{subSkillProgress}%</span>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Avatar sidebar */}
        <div
          className="w-56 flex-shrink-0 flex flex-col items-center justify-center py-10 px-4 gap-4"
          style={{ borderRight: "1px solid var(--border)", background: "var(--bg-subtle)" }}
        >
          <TeacherAvatar state={avatarState} />
          {correctStreak >= 2 && (
            <p className="text-xs font-semibold text-center" style={{ color: "var(--teal)" }}>
              {correctStreak} in a row
            </p>
          )}
          <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>{courseName}</p>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Scrollable question + choices area */}
          <div className="flex-1 overflow-y-auto px-12 py-10">
            {/* Tutor message */}
            {displayMessage ? (
              <p
                className="text-xl leading-relaxed mb-10 max-w-2xl"
                style={{ color: "var(--text)" }}
              >
                {displayMessage}
                {isStreaming && (
                  <span
                    className="inline-block w-0.5 h-5 ml-1 align-middle"
                    style={{ background: "var(--teal)", animation: "blink 1s step-end infinite" }}
                  />
                )}
              </p>
            ) : (
              <p className="text-base mb-10" style={{ color: "var(--text-muted)" }}>
                Starting...
              </p>
            )}

            {/* Choice cards — only show when not streaming */}
            {!isStreaming && choices.length > 0 && (
              <div className="flex flex-col gap-4 max-w-2xl">
                {choices.map((choice) => {
                  const isSelected = selectedChoice === choice.label;
                  return (
                    <ChoiceCard
                      key={choice.label}
                      choice={choice}
                      selected={isSelected}
                      disabled={avatarState === "thinking"}
                      onClick={() => handleChoiceClick(choice)}
                    />
                  );
                })}
              </div>
            )}

            {/* Free-recall input — shown when no choices and not streaming */}
            {!isStreaming && choices.length === 0 && displayMessage && (
              <div className="max-w-2xl flex gap-3">
                <input
                  type="text"
                  value={freeInputVal}
                  onChange={(e) => setFreeInputVal(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleFreeSubmit(); }}
                  placeholder="Type your answer..."
                  disabled={avatarState === "thinking"}
                  className="flex-1 px-4 py-3 rounded-xl text-sm outline-none"
                  style={{
                    border: "1px solid var(--border-dark)",
                    background: "var(--bg-subtle)",
                    color: "var(--text)",
                  }}
                />
                <button
                  onClick={handleFreeSubmit}
                  disabled={!freeInputVal.trim() || avatarState === "thinking"}
                  className="px-5 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
                  style={{ background: "var(--teal)" }}
                >
                  Submit
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
      `}</style>
    </div>
  );
}

function ChoiceCard({
  choice, selected, disabled, onClick,
}: {
  choice: Choice;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full text-left rounded-xl px-6 py-5 transition-all disabled:opacity-50"
      style={{
        border: `1.5px solid ${selected ? "var(--teal)" : "var(--border-dark)"}`,
        background: selected ? "var(--teal-light)" : "var(--bg)",
        cursor: disabled ? "not-allowed" : "pointer",
      }}
      onMouseEnter={(e) => {
        if (!disabled && !selected) {
          (e.currentTarget as HTMLElement).style.borderColor = "var(--teal)";
          (e.currentTarget as HTMLElement).style.background = "var(--teal-light)";
        }
      }}
      onMouseLeave={(e) => {
        if (!selected) {
          (e.currentTarget as HTMLElement).style.borderColor = "var(--border-dark)";
          (e.currentTarget as HTMLElement).style.background = "var(--bg)";
        }
      }}
    >
      <p className="text-base font-semibold mb-1" style={{ color: selected ? "var(--teal-dark)" : "var(--text)" }}>
        {choice.label}
      </p>
      <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
        {choice.description}
      </p>
    </button>
  );
}
