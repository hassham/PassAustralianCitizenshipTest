export interface Guide {
  slug: string;
  title: string;
  description: string;
  summary: string;
  minutes: number;
  published: string;
  checked: string;
}

export const guides = {
  format: {
    slug: 'citizenship-test-format-and-pass-mark',
    title: 'Citizenship Test Format and Pass Mark Explained',
    description:
      'How the Australian citizenship test works: 20 questions, 45 minutes, a 75% pass mark and 5 values questions that must all be correct.',
    summary: 'Questions, time limit, both pass rules and what you can do during the test.',
    minutes: 3,
    published: '2026-12-01',
    checked: '2026-12-01',
  },
  values: {
    slug: 'australian-values-questions',
    title: 'Australian Values Questions: What to Know',
    description:
      'The Australian values section of the citizenship test: why all five answers matter, the ideas it covers and how to practise them.',
    summary: 'Why the five values questions decide the result, and the ideas behind them.',
    minutes: 4,
    published: '2026-12-01',
    checked: '2026-12-01',
  },
  study: {
    slug: 'how-to-study-for-the-citizenship-test',
    title: 'How to Study for the Australian Citizenship Test',
    description:
      'A simple study plan for the Australian citizenship test using the official booklet, topic practice and timed mock tests.',
    summary: 'A step-by-step plan from first read to test day.',
    minutes: 4,
    published: '2026-12-01',
    checked: '2026-12-01',
  },
  booklet: {
    slug: 'our-common-bond-booklet',
    title: 'Our Common Bond: A Guide to the Official Booklet',
    description:
      'What is in Australian Citizenship: Our Common Bond, which parts are tested and how to read it efficiently.',
    summary: 'The four testable parts, where to find them and how to read them.',
    minutes: 3,
    published: '2026-12-01',
    checked: '2026-12-01',
  },
} satisfies Record<string, Guide>;

export const guideList: Guide[] = Object.values(guides);
export const guidePath = (guide: Guide) => `/guides/${guide.slug}/`;
