import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildWebBank } from '../src/lib/bank.ts';
import {
  createExam,
  formatClock,
  remainingMs,
  restoreExam,
  scoreExam,
  toExamConfig,
} from '../src/lib/exam.ts';

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const raw = json('../../assets/data/questions.json');
const featured = json('../src/data/featured.json');
const config = toExamConfig(json('../../assets/data/exam_config.json'));
const bank = buildWebBank(raw, featured);
const byId = new Map(bank.map((q) => [q.id, q]));

/** Seeded generator, so a failure can be reproduced. */
function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/** Answers every question correctly except the chosen number in each group. */
function answered(state, { wrongValues = 0, wrongOther = 0, skip = 0 } = {}) {
  const answers = {};
  let values = wrongValues;
  let other = wrongOther;
  let blank = skip;
  for (const id of state.ids) {
    const q = byId.get(id);
    let wrong = false;
    if (q.isValues && values > 0) {
      values--;
      wrong = true;
    } else if (!q.isValues && other > 0) {
      other--;
      wrong = true;
    } else if (!q.isValues && blank > 0) {
      blank--;
      continue;
    }
    answers[id] = q.options.find((o) => o.correct !== wrong).id;
  }
  return { ...state, answers };
}

test('web set has 60 approved questions in the planned mix', () => {
  assert.equal(bank.length, 60);
  const counts = {};
  for (const q of bank) counts[q.topic] = (counts[q.topic] ?? 0) + 1;
  assert.deepEqual(counts, { values: 18, people: 14, beliefs: 12, government: 16 });
  assert.equal(bank.filter((q) => q.isValues).length, 18);
});

test('web set never carries the templated wrong-answer explanations', () => {
  assert.doesNotMatch(JSON.stringify(bank), /does not match the cited section/);
});

test('a bad featured list stops the build', () => {
  const broken = (topics) => () => buildWebBank(raw, { verifiedAgainstBooklet: null, topics });
  assert.throws(broken({ values: ['v999'] }), /not in the bank/);
  assert.throws(broken({ values: ['v1', 'v1'] }), /listed twice/);
  assert.throws(broken({ values: ['p1'] }), /belongs to people/);
});

test('each mock test has 20 unique questions with exactly 5 values questions', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const state = createExam(bank, config, 1000, seeded(seed));
    assert.equal(state.ids.length, 20);
    assert.equal(new Set(state.ids).size, 20);
    assert.equal(state.ids.filter((id) => byId.get(id).isValues).length, 5);
    for (const id of state.ids) {
      assert.deepEqual(
        [...state.order[id]].sort(),
        byId.get(id).options.map((o) => o.id).sort(),
      );
    }
  }
});

test('15 of 20 with all values correct passes; 14 of 20 fails', () => {
  const state = createExam(bank, config, 0, seeded(7));
  const pass = scoreExam(answered(state, { wrongOther: 5 }), bank, config);
  assert.deepEqual([pass.correct, pass.percent, pass.passed], [15, 75, true]);
  const fail = scoreExam(answered(state, { wrongOther: 6 }), bank, config);
  assert.deepEqual([fail.correct, fail.overallMet, fail.valuesMet, fail.passed], [14, false, true, false]);
});

test('19 of 20 fails when the miss is a values question', () => {
  const state = createExam(bank, config, 0, seeded(8));
  const result = scoreExam(answered(state, { wrongValues: 1 }), bank, config);
  assert.deepEqual([result.correct, result.overallMet, result.valuesCorrect, result.passed], [19, true, 4, false]);
});

test('unanswered questions count as wrong and are reported', () => {
  const state = createExam(bank, config, 0, seeded(9));
  const result = scoreExam(answered(state, { skip: 3 }), bank, config);
  assert.deepEqual([result.correct, result.unanswered], [17, 3]);
});

test('the timer follows the clock and stops at zero', () => {
  const state = createExam(bank, config, 10_000, seeded(10));
  assert.equal(remainingMs(state, 10_000), 45 * 60_000);
  assert.equal(remainingMs(state, 10_000 + 60_000), 44 * 60_000);
  assert.equal(remainingMs(state, 10_000 + 60 * 60_000), 0);
  assert.equal(formatClock(45 * 60_000), '45:00');
  assert.equal(formatClock(59_001), '01:00');
  assert.equal(formatClock(0), '00:00');
});

test('saved progress is restored, and damaged or outdated progress is dropped', () => {
  const state = answered(createExam(bank, config, 0, seeded(11)), { wrongOther: 2 });
  state.current = 99;
  const restored = restoreExam(JSON.stringify(state), bank, config);
  assert.equal(restored.current, 19);
  assert.deepEqual(restored.answers, state.answers);
  assert.equal(restoreExam(null, bank, config), null);
  assert.equal(restoreExam('not json', bank, config), null);
  assert.equal(restoreExam('{}', bank, config), null);
  assert.equal(
    restoreExam(JSON.stringify({ ...state, ids: ['question-gone', ...state.ids.slice(1)] }), bank, config),
    null,
  );
});
