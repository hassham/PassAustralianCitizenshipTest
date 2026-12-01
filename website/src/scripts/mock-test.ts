// The timed mock test. Progress lives only in this browser's storage.
import type { WebQuestion } from '../lib/bank.ts';
import {
  createExam,
  formatClock,
  remainingMs,
  restoreExam,
  scoreExam,
  type ExamConfig,
  type ExamState,
} from '../lib/exam.ts';
import { el, readJson } from './dom.ts';

const STORAGE_KEY = 'mock-test-v1';
const WARNINGS = [10, 5, 1];

function start(root: HTMLElement) {
  const { questions, config } = readJson<{ questions: WebQuestion[]; config: ExamConfig }>(root);
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const announcer = root.querySelector<HTMLElement>('[data-announce]')!;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const needed = Math.ceil((config.questionCount * config.passPercentage) / 100);

  let state: ExamState | null = null;
  let ticker = 0;
  let warned = new Set<number>();
  let refresh: () => void = () => {};

  const load = () => {
    try {
      return restoreExam(localStorage.getItem(STORAGE_KEY), questions, config);
    } catch {
      return null;
    }
  };
  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* Private windows may refuse storage; the test still works. */
    }
  };

  const button = (text: string, style: string, onclick: () => void, extra = {}) =>
    el('button', { type: 'button', class: `btn btn-sm ${style}`, onclick, ...extra }, text);

  /** Brings the test back into view after the content changes. */
  function settle(target?: HTMLElement, always = false) {
    // 80px allows for the sticky header.
    if (always || root.getBoundingClientRect().top < 80) root.scrollIntoView({ block: 'start' });
    target?.focus({ preventScroll: true });
  }

  // ---- Start screen ---------------------------------------------------------

  function showIntro(focus = false) {
    stopTicker();
    const saved = load();
    const running = saved && saved.submittedAt === null;
    const heading = el('h2', { tabindex: '-1' }, running ? 'Your test is still running' : 'Ready when you are');
    const actions = el('div', { class: 'btn-row' });

    if (running) {
      const left = remainingMs(saved, Date.now());
      actions.append(
        button(left > 0 ? 'Resume test' : 'See your result', 'btn-accent', () => resume(saved)),
        button('Start a new test', 'btn-line', begin),
      );
    } else {
      actions.append(button('Start the test', 'btn-accent', begin));
      if (saved) actions.append(button('See your last result', 'btn-line', () => resume(saved)));
    }

    stage.replaceChildren(
      el(
        'div',
        { class: 'card' },
        heading,
        el(
          'p',
          {},
          running
            ? `The clock has kept running. Time left: ${formatClock(remainingMs(saved, Date.now()))}.`
            : `You will have ${config.durationMinutes} minutes for ${config.questionCount} questions. Pass with at least ${needed} correct, including all ${config.valuesCount} Australian values questions.`,
        ),
        actions,
      ),
    );
    if (focus) settle(heading);
  }

  function begin() {
    state = createExam(questions, config, Date.now());
    warned = new Set();
    save();
    showQuestion();
    settle(stage.querySelector('legend') ?? undefined, true);
    startTicker();
  }

  function resume(saved: ExamState) {
    state = saved;
    if (state.submittedAt !== null) return showResult(true);
    if (remainingMs(state, Date.now()) === 0) return submit(true);
    // Do not announce warnings for time already passed.
    warned = new Set(WARNINGS.filter((m) => remainingMs(state!, Date.now()) <= m * 60_000));
    showQuestion();
    settle(stage.querySelector('legend') ?? undefined, true);
    startTicker();
  }

  // ---- Timer ----------------------------------------------------------------

  function startTicker() {
    stopTicker();
    ticker = window.setInterval(tick, 250);
    tick();
  }
  function stopTicker() {
    window.clearInterval(ticker);
  }
  function tick() {
    if (!state || state.submittedAt !== null) return stopTicker();
    const left = remainingMs(state, Date.now());
    const clock = stage.querySelector<HTMLElement>('.clock');
    if (clock) {
      clock.textContent = formatClock(left);
      clock.classList.toggle('is-low', left <= 5 * 60_000);
    }
    for (const minutes of WARNINGS) {
      if (left > 0 && left <= minutes * 60_000 && !warned.has(minutes)) {
        warned.add(minutes);
        announcer.textContent = `${minutes} minute${minutes === 1 ? '' : 's'} remaining.`;
      }
    }
    if (left === 0) submit(true);
  }

  // ---- Questions ------------------------------------------------------------

  function showQuestion(focus = false) {
    if (!state) return;
    const current = state.current;
    const id = state.ids[current]!;
    const question = byId.get(id)!;
    const last = state.ids.length - 1;

    const legend = el('legend', { tabindex: '-1' }, question.text);
    const fieldset = el('fieldset', {}, legend);
    for (const optionId of state.order[id]!) {
      const option = question.options.find((o) => o.id === optionId)!;
      const input = el('input', {
        type: 'radio',
        name: 'mock-answer',
        value: option.id,
        checked: state.answers[id] === option.id,
      });
      input.addEventListener('change', () => {
        if (!state || remainingMs(state, Date.now()) === 0) return tick();
        state.answers[id] = option.id;
        save();
        refresh();
      });
      fieldset.append(el('label', { class: 'option' }, input, el('span', {}, option.text)));
    }

    const answeredText = el('span', {});
    const confirm = el('div', { class: 'card confirm', hidden: true });
    const flag = button('', 'btn-line', () => {
      const flags = state!.flags;
      state!.flags = flags.includes(id) ? flags.filter((f) => f !== id) : [...flags, id];
      save();
      refresh();
    });

    const numbers = el('ol', { class: 'numbers', 'aria-label': 'All questions' });
    const numberButtons = state.ids.map((_, index) => {
      const b = el('button', { type: 'button', onclick: () => go(index) }, String(index + 1));
      numbers.append(el('li', {}, b));
      return b;
    });

    refresh = () => {
      const s = state!;
      const count = Object.keys(s.answers).length;
      answeredText.textContent = `${count}/${s.ids.length} answered`;
      const flagged = s.flags.includes(id);
      flag.textContent = flagged ? 'Remove flag' : 'Flag for review';
      flag.setAttribute('aria-pressed', String(flagged));
      numberButtons.forEach((b, index) => {
        const qid = s.ids[index]!;
        const isAnswered = Boolean(s.answers[qid]);
        const isFlagged = s.flags.includes(qid);
        b.classList.toggle('is-answered', isAnswered);
        b.classList.toggle('is-flagged', isFlagged);
        if (index === current) b.setAttribute('aria-current', 'step');
        b.setAttribute(
          'aria-label',
          `Question ${index + 1}, ${isAnswered ? 'answered' : 'not answered'}${isFlagged ? ', flagged' : ''}`,
        );
      });
    };

    function askSubmit() {
      const unanswered = state!.ids.length - Object.keys(state!.answers).length;
      const heading = el('h3', { tabindex: '-1' }, 'Submit your test?');
      confirm.replaceChildren(
        heading,
        el(
          'p',
          {},
          unanswered === 0
            ? 'You have answered every question.'
            : `You have ${unanswered} unanswered question${unanswered === 1 ? '' : 's'}, which will count as incorrect.`,
        ),
        el(
          'div',
          { class: 'btn-row' },
          button('Submit now', 'btn-accent', () => submit(false)),
          button('Keep working', 'btn-line', () => {
            confirm.hidden = true;
            legend.focus();
          }),
        ),
      );
      confirm.hidden = false;
      confirm.scrollIntoView({ block: 'nearest' });
      heading.focus({ preventScroll: true });
    }

    stage.replaceChildren(
      el(
        'div',
        { class: 'exam-bar' },
        el(
          'div',
          {},
          el('span', { class: 'visually-hidden' }, 'Time remaining '),
          el('span', { class: 'clock', role: 'timer' }, formatClock(remainingMs(state, Date.now()))),
        ),
        answeredText,
        button('Submit', 'btn-primary', askSubmit),
      ),
      el(
        'div',
        { class: 'card' },
        el(
          'div',
          { class: 'quiz-meta' },
          el('span', {}, `Question ${current + 1} of ${state.ids.length}`),
          el('span', {}, question.isValues ? 'Australian values' : ''),
        ),
        el('div', { class: 'quiz-bar', 'aria-hidden': 'true' }, el('span', { style: `width:${((current + 1) / state.ids.length) * 100}%` })),
        fieldset,
        el(
          'div',
          { class: 'quiz-actions' },
          button('Previous', 'btn-line', () => go(current - 1), { disabled: current === 0 }),
          flag,
          current === last
            ? button('Review and submit', 'btn-accent', askSubmit)
            : button('Next', 'btn-primary', () => go(current + 1)),
        ),
        numbers,
        el('p', { class: 'legend-row' }, 'Shaded numbers are answered. A gold dot marks a flagged question.'),
      ),
      confirm,
    );
    refresh();
    if (focus) settle(legend);
  }

  function go(index: number) {
    if (!state) return;
    state.current = Math.min(Math.max(0, index), state.ids.length - 1);
    save();
    showQuestion(true);
    tick();
  }

  // ---- Results --------------------------------------------------------------

  function submit(timedOut: boolean) {
    if (!state || state.submittedAt !== null) return;
    stopTicker();
    state.submittedAt = timedOut ? state.endsAt : Date.now();
    save();
    showResult(true);
    announcer.textContent = timedOut ? 'Time is up. Your test has been submitted.' : 'Test submitted.';
  }

  function showResult(focus = false) {
    if (!state) return;
    stopTicker();
    const result = scoreExam(state, questions, config);
    const used = (state.submittedAt ?? state.endsAt) - state.startedAt;
    const heading = el('h2', { tabindex: '-1' }, result.passed ? 'You passed this mock test' : 'Not passed yet');
    const requirement = (label: string, value: string, met: boolean) =>
      el('li', {}, el('span', {}, label), el('strong', {}, `${value} ${met ? '✓' : '✗'}`));

    const reviewList = el('div', {});
    const missed = state.ids.filter(
      (id) => !byId.get(id)!.options.some((o) => o.correct && o.id === state!.answers[id]),
    );

    function renderReview(ids: string[]) {
      reviewList.replaceChildren(
        ...ids.map((id) => {
          const question = byId.get(id)!;
          const fieldset = el('div', { class: 'is-locked' });
          for (const optionId of state!.order[id]!) {
            const option = question.options.find((o) => o.id === optionId)!;
            const chosen = state!.answers[id] === option.id;
            const mark = option.correct
              ? chosen
                ? '✓ Your answer'
                : '✓ Correct answer'
              : chosen
                ? '✗ Your answer'
                : '';
            fieldset.append(
              el(
                'div',
                { class: `option ${option.correct ? 'is-correct' : chosen ? 'is-wrong' : ''}` },
                el('span', {}, option.text),
                mark && el('span', { class: 'option-mark' }, mark),
              ),
            );
          }
          return el(
            'article',
            { class: 'card review-item' },
            el(
              'div',
              { class: 'quiz-meta' },
              el('span', {}, `Question ${state!.ids.indexOf(id) + 1}`),
              el('span', {}, state!.answers[id] ? (question.isValues ? 'Australian values' : '') : 'Not answered'),
            ),
            el('h3', {}, question.text),
            fieldset,
            el(
              'div',
              { class: 'feedback' },
              question.explanation,
              el('span', { class: 'ref' }, `Our Common Bond, ${question.reference}`),
            ),
          );
        }),
      );
    }

    const filters = el('div', { class: 'btn-row', role: 'group', 'aria-label': 'Choose which answers to review' });
    const choices: [string, string[]][] = [[`All ${state.ids.length}`, state.ids]];
    if (missed.length > 0) choices.unshift([`Missed (${missed.length})`, missed]);
    const filterButtons = choices.map(([label, ids], index) =>
      button(label, index === 0 ? 'btn-primary' : 'btn-line', () => {
        filterButtons.forEach((b, i) => {
          b.className = `btn btn-sm ${i === index ? 'btn-primary' : 'btn-line'}`;
          b.setAttribute('aria-pressed', String(i === index));
        });
        renderReview(ids);
      }, { 'aria-pressed': String(index === 0) }),
    );
    filters.append(...filterButtons);
    renderReview(choices[0]![1]);

    const promo = (document.getElementById('mock-app') as HTMLTemplateElement).content.cloneNode(true);

    stage.replaceChildren(
      el(
        'div',
        { class: 'card result-head quiz-score' },
        el('span', { class: `verdict ${result.passed ? 'pass' : 'fail'}` }, result.passed ? 'Passed' : 'Not passed'),
        el('p', {}, el('span', { class: 'big' }, `${result.correct}/${result.total}`)),
        heading,
        el(
          'p',
          {},
          result.passed
            ? 'Both pass rules were met. Try another to make sure it was not luck.'
            : !result.valuesMet && result.overallMet
              ? 'Your overall score was high enough, but every Australian values question must be correct.'
              : 'Review the answers below, then try again.',
        ),
        el(
          'ul',
          { class: 'requirements' },
          requirement(`At least ${needed} correct`, `${result.correct}/${result.total}`, result.overallMet),
          requirement('All values questions correct', `${result.valuesCorrect}/${result.valuesTotal}`, result.valuesMet),
          el('li', {}, el('span', {}, 'Time used'), el('strong', {}, formatClock(used))),
        ),
        el(
          'div',
          { class: 'quiz-actions' },
          button('Take another test', 'btn-accent', begin),
          el('a', { class: 'btn btn-line btn-sm', href: '/practice/australian-values/' }, 'Practise values questions'),
        ),
      ),
      promo,
      el('h2', {}, 'Review your answers'),
      filters,
      el('div', { style: 'height:16px' }),
      reviewList,
    );
    if (focus) settle(heading);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state && state.submittedAt === null) tick();
  });

  showIntro();
}

const root = document.getElementById('mock');
if (root) start(root);
