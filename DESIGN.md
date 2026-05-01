# Study App — Design Document

**One-line goal:** Make users actively think every 20 seconds.

---

## Product North Star

This is a **guided study session tool first**. The calendar, flashcards, and planner exist only to feed users into a study session. Every screen asks: does this get the user thinking faster?

---

## v1 Scope (Hard Boundary)

**Build:**
- Syllabus upload → parse → confirm → save
- Dashboard (one primary CTA)
- Study session (core Socratic loop)
- Inline flashcard creation from wrong answers
- Mastery tracking per sub-skill
- User auth + multi-course support

**Delay:**
- Full FullCalendar UI (replace with "next 3 deadlines" list)
- Complex analytics dashboard
- Study plan generator
- Streaks / gamification (add after core loop works)

---

## Core Learning Loop

Every session follows this exact sequence — no exceptions:

```
1. Dashboard shows ONE recommended action
2. User enters study session (2–5 min target)
3. Concept intro via analogy
4. User makes a choice (2–3 named options)
5. Feedback: validate or redirect + brief explanation
6. Twist/edge case introduced
7. Mastery scores updated silently
8. Session end: wrong answers auto-queue as flashcards
9. Dashboard updates CTA based on new mastery state
```

---

## Interaction Engine (Enforced Format)

Every AI response must follow this structure. The system prompt enforces it:

```
[Setup]     — 1–2 sentence analogy or scenario. No jargon yet.
[Choice]    — Present 2–3 named options (not A/B/C labels)
[Reaction]  — After user picks: validate or redirect (1–2 sentences)
[Twist]     — One complication or edge case
[Question]  — Always end with a question
```

**Hard rules for the system prompt:**
- Max 3 sentences before asking the user something
- Must end with a question — never a statement
- If wrong: redirect with "Actually, let's think about X..." — never just say "incorrect"
- Connect informal analogy to formal term after user identifies it themselves
- No bullet lists in responses — all prose, conversational tone

**Variation (prevent script feel):**
- 30% of turns: open with a direct question, no setup
- 20% of turns: no multiple choice — force free recall ("What do you think happens when...")
- Occasional multi-step challenge after 3+ correct answers
- Handle partial correctness: "That's half right — what about the memory side?"

---

## Understanding Model (Real Tracking, Not Fake)

Each topic is broken into **sub-skills**. Example for DFS:

```
dfs_traversal_order      ← can they trace through a tree?
dfs_optimality           ← do they know it's not optimal?
dfs_memory               ← do they understand stack vs queue?
dfs_cycle_handling       ← do they know about visited sets?
```

**Scoring per response:**
```
correct, no hint  → +10
correct, with hint → +5
wrong             → −2 (floor 0)
```

**Usage:**
- Score < 40 → ask foundational question
- Score 40–70 → introduce edge case
- Score > 70 → move to next sub-skill or challenge
- Score drives flashcard priority: low-score sub-skills reviewed soonest

---

## Visual Layer

Visuals explain concepts — they do not decorate.

| When | What |
|---|---|
| Tree/graph topics | Animated step-through diagram (SVG, not image) |
| Wrong answer | Visual diff: "you said X, here's why Y is different" |
| Mastery state | Per-topic progress bars on dashboard |
| Session progress | Top bar: "4 of 9 sub-skills covered" |

Avatar occupies ~25% of the study session view (not 40%). It reacts — it does not dominate. Four states: `idle`, `thinking` (while AI streams), `speaking` (response ready), `celebrating` (strong correct answer).

---

## Syllabus Parsing

**Never auto-save.** Always show a confirmation step.

```
1. Upload PDF / paste text
2. Show "Draft generated" view with extracted data:
   - Course name, instructor, term
   - List of all detected deadlines (editable inline)
   - List of detected topics in order
3. User edits any wrong fields
4. User clicks "Looks good" → saved to DB
```

Positioning copy: "Here's what I found — check it before we save."

---

## Screens & Layout (Desktop)

### Landing
- Large centered upload zone
- Below: 3 short feature statements (no bullet icons, just text)
- "Or jump straight into a topic →" text link

### Onboarding (first time, no syllabus)
- Ask: what subject? what's coming up next?
- Generate a minimal course shell and start a session immediately
- Do not force syllabus upload

### Dashboard
- Left sidebar: course switcher (text links, no icons) + nav
- Center: greeting + **one primary CTA card** ("Continue: DFS → Cycle Handling")
- Below CTA: next 3 deadlines (text list, no calendar widget)
- Right: mastery meters per topic (simple bars, labeled)

### Study Session
- Left 25%: teacher avatar + speech bubble
- Right 75%: question text (large, readable) + named choice cards
- Top bar: topic label + sub-skill progress ("3/7 sub-skills")
- Bottom: session timer (optional, toggleable)
- No nav during session — full focus

### Flashcard Review
- Triggered from dashboard ("3 cards due") or after a session
- Card flip animation
- SM-2 rating: Again / Hard / Good / Easy (text buttons, no icons)
- Inline — not a separate page navigation

---

## Auth & User Model (Missing from Original Plan)

- Email + password auth (simple, no OAuth for v1)
- Each user has many courses
- Each course has: events, flashcards, sessions, mastery scores
- Session persistence: "Continue where you left off" — last open sub-skill stored per course
- Guest mode: localStorage only, nudge to sign up after first session ends

---

## Error States & Loading UX (Missing from Original Plan)

| State | Handling |
|---|---|
| DeepSeek API timeout | Show "Taking longer than usual..." after 5s, retry once, then show fallback question |
| PDF parse fails | Show text paste fallback immediately — no dead end |
| Invalid AI response | Server-side validator: check length, check ends with `?`, auto-rewrite if not |
| Network offline | Flashcard review still works (local SM-2 data), session shows offline banner |

---

## Data Model Risks

`messages_json` and `plan_json` as blob columns are fine for v1 but will break personalization later. When mastery tracking needs to query sub-skill history across sessions, these need to be normalized. Flag for v2 refactor.

**Safe for v1:**
```
study_sessions.messages_json   ← conversation history blob
```

**Refactor before v2:**
```
Extract to:  session_turns(id, session_id, role, content, sub_skill_id, score_delta)
```

---

## Feature Integration (One System, Not Three)

```
Study session ends
  └─ wrong answers → flashcard queue (auto)
  └─ mastery scores → dashboard CTA updates
  └─ if deadline within 7 days → dashboard shows "Midterm in 4 days" banner

Flashcard reviewed
  └─ SM-2 score → mastery score update
  └─ if sub-skill mastered → unlocks next sub-skill in session

Syllabus parsed
  └─ deadlines → event table
  └─ topic list → pre-populates sub-skill tree
  └─ first event within 14 days → dashboard CTA = "Start studying for [exam]"
```

---

## Tone & Copy Rules

- Never list features ("I can do X, Y, Z")
- Always state the next action ("Here's what we're doing next.")
- "Draft generated" not "I automatically detected"
- "Here's what I found" not "I have successfully processed"
- Session end: one sentence summary + one question ("You got DFS memory down. Want to tackle cycle handling next?")

---

## Khan Academy Visual Rules

- Colors: teal `#1CA696`, dark text `#21242C`, bg `#F7F7F7`, border `#EBEBEB`
- No icon libraries
- Navigation = text links only
- Buttons = text + fill or border
- No drop shadows (use border instead)
- Font: Inter or system-ui
- Generous whitespace — content never touches edges
