"use client";
import { useEffect, useState } from "react";

export type AvatarState = "idle" | "thinking" | "speaking" | "celebrating";

interface Props {
  state: AvatarState;
  message?: string;
}

export function TeacherAvatar({ state, message }: Props) {
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 150);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  const eyeHeight = blink ? 1 : 8;

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      {/* Avatar */}
      <div
        className="relative"
        style={{
          animation:
            state === "idle"
              ? "breathe 4s ease-in-out infinite"
              : state === "celebrating"
              ? "bounce 0.5s ease-in-out 3"
              : state === "thinking"
              ? "sway 2s ease-in-out infinite"
              : "nod 1.2s ease-in-out infinite",
        }}
      >
        <svg width="120" height="140" viewBox="0 0 120 140" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Body */}
          <rect x="30" y="95" width="60" height="45" rx="8" fill="#1CA696" />
          {/* Collar / shirt detail */}
          <path d="M50 95 L60 110 L70 95" fill="#0A7566" />
          {/* Neck */}
          <rect x="50" y="88" width="20" height="12" rx="4" fill="#F5CBA7" />
          {/* Head */}
          <ellipse cx="60" cy="68" rx="32" ry="34" fill="#F5CBA7" />
          {/* Hair */}
          <ellipse cx="60" cy="40" rx="32" ry="14" fill="#4A3728" />
          <rect x="28" y="40" width="12" height="20" rx="6" fill="#4A3728" />
          <rect x="80" y="40" width="12" height="20" rx="6" fill="#4A3728" />
          {/* Glasses frame */}
          <rect x="34" y="62" width="20" height="13" rx="6" fill="none" stroke="#4A3728" strokeWidth="2.5" />
          <rect x="66" y="62" width="20" height="13" rx="6" fill="none" stroke="#4A3728" strokeWidth="2.5" />
          <line x1="54" y1="68" x2="66" y2="68" stroke="#4A3728" strokeWidth="2" />
          <line x1="28" y1="68" x2="34" y2="68" stroke="#4A3728" strokeWidth="2" />
          <line x1="86" y1="68" x2="92" y2="68" stroke="#4A3728" strokeWidth="2" />
          {/* Eyes */}
          <ellipse cx="44" cy="68" rx="4" ry={eyeHeight / 2} fill="#21242C" />
          <ellipse cx="76" cy="68" rx="4" ry={eyeHeight / 2} fill="#21242C" />
          {/* Mouth */}
          {state === "celebrating" ? (
            <path d="M50 82 Q60 92 70 82" stroke="#21242C" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : state === "thinking" ? (
            <path d="M52 84 Q60 82 68 84" stroke="#21242C" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : (
            <path d="M50 84 Q60 90 70 84" stroke="#21242C" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          )}
          {/* Thinking: hand on chin */}
          {state === "thinking" && (
            <>
              <ellipse cx="42" cy="105" rx="10" ry="8" fill="#F5CBA7" />
              <line x1="42" y1="97" x2="42" y2="88" stroke="#F5CBA7" strokeWidth="8" strokeLinecap="round" />
            </>
          )}
        </svg>
      </div>

      {/* Speech bubble */}
      {message && (
        <div
          className="relative max-w-xs px-4 py-3 rounded-2xl text-sm leading-relaxed"
          style={{
            background: "var(--bg-subtle)",
            border: "1px solid var(--border)",
            color: "var(--text)",
          }}
        >
          <div
            className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-2 overflow-hidden"
          >
            <div
              className="w-3 h-3 rotate-45 -mt-1.5 mx-auto"
              style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)" }}
            />
          </div>
          {state === "thinking" ? (
            <span style={{ color: "var(--text-muted)" }}>Thinking...</span>
          ) : (
            message
          )}
        </div>
      )}

      <style>{`
        @keyframes breathe {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-4px); }
        }
        @keyframes sway {
          0%, 100% { transform: rotate(-3deg); }
          50% { transform: rotate(3deg); }
        }
        @keyframes nod {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          25% { transform: translateY(-3px) rotate(-1deg); }
          75% { transform: translateY(-3px) rotate(1deg); }
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-12px); }
        }
      `}</style>
    </div>
  );
}
