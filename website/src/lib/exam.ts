// Mock exam rules. Selection and scoring mirror the app
// (lib/features/exams/data/exam_repository.dart).
import type { WebQuestion } from './bank.ts';

export interface ExamConfig {
  questionCount: number;
  durationMinutes: number;
  passPercentage: number;
  valuesCount: number;
  requireAllValues: boolean;
}

export interface ExamState {
  version: 1;
  ids: string[];
  /** Option ids in the order shown, per question. */
  order: Record<string, string[]>;
  answers: Record<string, string>;
  flags: string[];
  current: number;
  startedAt: number;
  endsAt: number;
  submittedAt: number | null;
}

export interface ExamResult {
  correct: number;
  total: number;
  percent: number;
  valuesCorrect: number;
  valuesTotal: number;
  unanswered: number;
  overallMet: boolean;
  valuesMet: boolean;
  passed: boolean;
}

export function toExamConfig(raw: {
  questionCount: number;
  durationMinutes: number;
  passPercentage: number;
  australianValuesQuestionCount: number;
  requireAllAustralianValuesCorrect: boolean;
}): ExamConfig {
  return {
    questionCount: raw.questionCount,
    durationMinutes: raw.durationMinutes,
    passPercentage: raw.passPercentage,
    valuesCount: raw.australianValuesQuestionCount,
    requireAllValues: raw.requireAllAustralianValuesCorrect,
  };
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createExam(
  bank: readonly WebQuestion[],
  config: ExamConfig,
  now: number,
  random: () => number = Math.random,
): ExamState {
  const values = shuffle(bank.filter((q) => q.isValues), random);
  const other = shuffle(bank.filter((q) => !q.isValues), random);
  const otherCount = config.questionCount - config.valuesCount;
  if (values.length < config.valuesCount || other.length < otherCount) {
    throw new Error('Not enough questions to build a mock test.');
  }
  const chosen = shuffle(
    [...values.slice(0, config.valuesCount), ...other.slice(0, otherCount)],
    random,
  );
  return {
    version: 1,
    ids: chosen.map((q) => q.id),
    order: Object.fromEntries(
      chosen.map((q) => [q.id, shuffle(q.options.map((o) => o.id), random)]),
    ),
    answers: {},
    flags: [],
    current: 0,
    startedAt: now,
    endsAt: now + config.durationMinutes * 60_000,
    submittedAt: null,
  };
}

/** Based on the clock, not on ticks, so closing the tab does not pause it. */
export function remainingMs(state: ExamState, now: number): number {
  return Math.max(0, state.endsAt - now);
}

export function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function scoreExam(
  state: ExamState,
  bank: readonly WebQuestion[],
  config: ExamConfig,
): ExamResult {
  const byId = new Map(bank.map((q) => [q.id, q]));
  let correct = 0;
  let valuesCorrect = 0;
  let valuesTotal = 0;
  let unanswered = 0;

  for (const id of state.ids) {
    const question = byId.get(id);
    if (!question) throw new Error(`Unknown question ${id}.`);
    const answer = state.answers[id];
    const right = question.options.some((o) => o.id === answer && o.correct);
    if (!answer) unanswered++;
    if (right) correct++;
    if (question.isValues) {
      valuesTotal++;
      if (right) valuesCorrect++;
    }
  }

  const total = state.ids.length;
  const percent = total === 0 ? 0 : (correct * 100) / total;
  const overallMet = percent >= config.passPercentage;
  const valuesMet =
    !config.requireAllValues ||
    (valuesTotal === config.valuesCount && valuesCorrect === config.valuesCount);
  return {
    correct,
    total,
    percent,
    valuesCorrect,
    valuesTotal,
    unanswered,
    overallMet,
    valuesMet,
    passed: overallMet && valuesMet,
  };
}

/** Accepts saved progress only if it still matches the current questions. */
export function restoreExam(
  saved: string | null,
  bank: readonly WebQuestion[],
  config: ExamConfig,
): ExamState | null {
  if (!saved) return null;
  try {
    const state = JSON.parse(saved) as ExamState;
    if (state.version !== 1 || state.ids.length !== config.questionCount) return null;
    if (!Number.isFinite(state.startedAt) || !Number.isFinite(state.endsAt)) return null;
    const byId = new Map(bank.map((q) => [q.id, q]));
    for (const id of state.ids) {
      const question = byId.get(id);
      const order = state.order[id];
      if (!question || !order || order.length !== question.options.length) return null;
      const optionIds = new Set(question.options.map((o) => o.id));
      if (!order.every((optionId) => optionIds.has(optionId))) return null;
      if (state.answers[id] && !optionIds.has(state.answers[id])) return null;
    }
    if (!Array.isArray(state.flags)) return null;
    state.current = Math.min(Math.max(0, state.current | 0), state.ids.length - 1);
    return state;
  } catch {
    return null;
  }
}
