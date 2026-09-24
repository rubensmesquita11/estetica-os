// Revisão espaçada SM-2 (Wozniak), com 4 botões mapeados para a nota 0–5.
// "Errei" volta em 10 minutos para reaparecer ainda na sessão.

export type Rating = "errei" | "dificil" | "bom" | "facil";

export interface ReviewState {
  ease: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
}

export const RATING_QUALITY: Record<Rating, number> = { errei: 1, dificil: 3, bom: 4, facil: 5 };

export const NEW_CARD: ReviewState = { ease: 2.5, intervalDays: 0, repetitions: 0, lapses: 0 };

const DAY = 86_400_000;
const RELEARN_MS = 10 * 60_000;

export function sm2(state: ReviewState, rating: Rating, now = new Date()): ReviewState & { dueAt: Date } {
  const q = RATING_QUALITY[rating];
  const ease = Math.max(1.3, state.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));

  if (q < 3) {
    return { ease, intervalDays: 0, repetitions: 0, lapses: state.lapses + 1, dueAt: new Date(now.getTime() + RELEARN_MS) };
  }

  let intervalDays: number;
  if (state.repetitions === 0) intervalDays = q === 5 ? 4 : 1;
  else if (state.repetitions === 1) intervalDays = 6;
  else intervalDays = Math.round(Math.max(1, state.intervalDays) * ease);

  return {
    ease,
    intervalDays,
    repetitions: state.repetitions + 1,
    lapses: state.lapses,
    dueAt: new Date(now.getTime() + intervalDays * DAY),
  };
}
