// One question at a time, with the answer and booklet reference straight away.
import type { WebQuestion } from '../lib/bank.ts';
import { shuffle } from '../lib/exam.ts';
import { el, readJson } from './dom.ts';

function start(root: HTMLElement) {
  const bank = readJson<WebQuestion[]>(root);
  const stage = root.querySelector<HTMLElement>('[data-stage]');
  if (!stage || !bank?.length) return;
  const roundSize = Math.min(Number(root.dataset.round) || bank.length, bank.length);

  let round: WebQuestion[] = [];
  let index = 0;
  let score = 0;

  function restart(focus: boolean) {
    round = shuffle(bank).slice(0, roundSize);
    index = 0;
    score = 0;
    show(focus);
  }

  function show(focus: boolean) {
    const question = round[index];
    const name = `${root.id}-answer`;
    const legend = el('legend', { tabindex: '-1' }, question.text);
    const fieldset = el('fieldset', {}, legend);
    const feedback = el('div', { 'aria-live': 'polite' });
    const next = el(
      'button',
      {
        type: 'button',
        class: 'btn btn-primary btn-sm',
        disabled: true,
        onclick: () => {
          index++;
          if (index < round.length) show(true);
          else finish();
        },
      },
      index + 1 < round.length ? 'Next question' : 'See your score',
    );

    const options = shuffle(question.options).map((option) => {
      const input = el('input', { type: 'radio', name, value: option.id });
      const label = el('label', { class: 'option' }, input, el('span', {}, option.text));
      input.addEventListener('change', () => answer(option.correct, label));
      return { option, input, label };
    });
    fieldset.append(...options.map((o) => o.label));

    function answer(right: boolean, chosen: HTMLElement) {
      if (right) score++;
      fieldset.classList.add('is-locked');
      for (const { option, input, label } of options) {
        input.disabled = true;
        if (option.correct) {
          label.classList.add('is-correct');
          label.append(el('span', { class: 'option-mark' }, '✓ Correct'));
        }
      }
      if (!right) {
        chosen.classList.add('is-wrong');
        chosen.append(el('span', { class: 'option-mark' }, '✗ Your answer'));
      }
      feedback.replaceChildren(
        el(
          'div',
          { class: 'feedback' },
          el('strong', {}, right ? 'Correct' : 'Not quite'),
          question.explanation,
          el('span', { class: 'ref' }, `Our Common Bond, ${question.reference}`),
        ),
      );
      next.disabled = false;
      next.focus({ preventScroll: true });
    }

    stage!.replaceChildren(
      el(
        'div',
        { class: 'quiz-meta' },
        el('span', {}, `Question ${index + 1} of ${round.length}`),
        el('span', {}, `Score ${score}`),
      ),
      el('div', { class: 'quiz-bar', 'aria-hidden': 'true' }, el('span', { style: `width:${((index + 1) / round.length) * 100}%` })),
      fieldset,
      feedback,
      el('div', { class: 'quiz-actions' }, el('span', {}), next),
    );
    if (focus) legend.focus({ preventScroll: true });
  }

  function finish() {
    const heading = el('p', { tabindex: '-1' }, el('span', { class: 'big' }, `${score}/${round.length}`));
    stage!.replaceChildren(
      el(
        'div',
        { class: 'quiz-score' },
        heading,
        el(
          'p',
          {},
          score === round.length
            ? 'Every answer correct.'
            : 'Go again until you can get every one of these right.',
        ),
        el(
          'div',
          { class: 'quiz-actions' },
          el('button', { type: 'button', class: 'btn btn-line btn-sm', onclick: () => restart(true) }, 'Try again'),
          el('a', { class: 'btn btn-accent btn-sm', href: '/practice-test/' }, 'Take the timed mock test'),
        ),
      ),
    );
    heading.focus({ preventScroll: true });
  }

  restart(false);
}

document.querySelectorAll<HTMLElement>('[data-practice]').forEach(start);
