// SM-2 spaced repetition algorithm (Anki-style)
export type Rating = 0 | 1 | 2 | 3; // Again=0, Hard=1, Good=2, Easy=3

export interface SM2Card {
  easeFactor: number;
  interval: number;
  reps: number;
}

export function sm2(card: SM2Card, rating: Rating): SM2Card {
  let { easeFactor, interval, reps } = card;

  if (rating < 2) {
    reps = 0;
    interval = 1;
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.round(interval * easeFactor);

    reps += 1;
  }

  easeFactor = Math.max(1.3, easeFactor + 0.1 - (3 - rating) * (0.08 + (3 - rating) * 0.02));

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + interval);

  return { easeFactor, interval, reps, dueDate } as SM2Card & { dueDate: Date };
}

export function isDue(dueDate: Date): boolean {
  return new Date() >= new Date(dueDate);
}
