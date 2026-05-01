"use client";
import { useState } from "react";
import Link from "next/link";

interface Card {
  id: string;
  front: string;
  back: string;
  subSkill?: string;
  reps: number;
}

interface Props {
  courseId: string;
  courseName: string;
  cards: Card[];
}

export function FlashcardsClient({ courseId, courseName, cards: initialCards }: Props) {
  const [cards, setCards] = useState(initialCards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const card = cards[index];
  const total = cards.length;

  async function rate(rating: 0 | 1 | 2 | 3) {
    if (!card) return;
    setSaving(true);
    await fetch("/api/flashcards", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId: card.id, rating }),
    });
    setSaving(false);

    if (index + 1 >= cards.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setFlipped(false);
    }
  }

  if (cards.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ background: "var(--bg)" }}>
        <div className="text-center max-w-sm">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
            style={{ background: "var(--teal-light)" }}
          >
            <span className="text-2xl" style={{ color: "var(--teal)" }}>✓</span>
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: "var(--text)" }}>All caught up</h2>
          <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
            No cards are due right now. Keep studying to add more.
          </p>
          <Link
            href={`/study/${courseId}`}
            className="inline-block px-5 py-2.5 rounded-lg text-white text-sm font-semibold"
            style={{ background: "var(--teal)" }}
          >
            Study session
          </Link>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ background: "var(--bg)" }}>
        <div className="text-center max-w-sm">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
            style={{ background: "var(--teal-light)" }}
          >
            <span className="text-2xl" style={{ color: "var(--teal)" }}>✓</span>
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: "var(--text)" }}>Session done</h2>
          <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
            You reviewed {total} card{total > 1 ? "s" : ""}.
          </p>
          <div className="flex gap-3 justify-center">
            <Link
              href="/dashboard"
              className="px-5 py-2.5 rounded-lg text-sm font-medium"
              style={{ border: "1px solid var(--border-dark)", color: "var(--text)" }}
            >
              Dashboard
            </Link>
            <Link
              href={`/study/${courseId}`}
              className="px-5 py-2.5 rounded-lg text-white text-sm font-semibold"
              style={{ background: "var(--teal)" }}
            >
              Study session
            </Link>
          </div>
        </div>
      </div>
    );
  }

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
        <span className="text-sm" style={{ color: "var(--text-muted)" }}>
          {index + 1} / {total}
        </span>
      </header>

      {/* Progress */}
      <div className="h-1" style={{ background: "var(--border)" }}>
        <div
          className="h-1 transition-all duration-300"
          style={{ width: `${((index) / total) * 100}%`, background: "var(--teal)" }}
        />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {card.subSkill && (
          <p className="text-xs mb-6 px-3 py-1 rounded-full" style={{ background: "var(--teal-light)", color: "var(--teal-dark)" }}>
            {card.subSkill}
          </p>
        )}

        {/* Card */}
        <div
          className="w-full max-w-xl min-h-48 rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all"
          style={{
            border: "1px solid var(--border)",
            background: flipped ? "var(--teal-light)" : "var(--bg)",
          }}
          onClick={() => !flipped && setFlipped(true)}
        >
          {!flipped ? (
            <>
              <p className="text-lg font-medium mb-4" style={{ color: "var(--text)" }}>
                {card.front}
              </p>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                Click to reveal
              </p>
            </>
          ) : (
            <p className="text-lg" style={{ color: "var(--teal-dark)" }}>
              {card.back}
            </p>
          )}
        </div>

        {/* Rating buttons */}
        {flipped && (
          <div className="flex gap-3 mt-8">
            {[
              { label: "Again", rating: 0 as const, color: "var(--red)", bg: "var(--red-light)" },
              { label: "Hard", rating: 1 as const, color: "var(--orange)", bg: "var(--orange-light)" },
              { label: "Good", rating: 2 as const, color: "var(--teal-dark)", bg: "var(--teal-light)" },
              { label: "Easy", rating: 3 as const, color: "var(--blue)", bg: "var(--blue-light)" },
            ].map(({ label, rating, color, bg }) => (
              <button
                key={label}
                onClick={() => rate(rating)}
                disabled={saving}
                className="px-6 py-2.5 rounded-xl text-sm font-semibold transition-opacity disabled:opacity-40"
                style={{ background: bg, color }}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {!flipped && (
          <p className="mt-6 text-sm" style={{ color: "var(--text-muted)" }}>
            Try to recall the answer before flipping
          </p>
        )}
      </div>
    </div>
  );
}
