import type { TopicId } from './bank.ts';

export interface Topic {
  id: TopicId;
  slug: string;
  part: number;
  name: string;
  short: string;
  title: string;
  description: string;
  intro: string;
  covers: string[];
  pages: string;
}

export const topics: Topic[] = [
  {
    id: 'people',
    slug: 'australia-and-its-people',
    part: 1,
    name: 'Australia and its people',
    short: 'History, states and territories, national days and symbols.',
    title: 'Australia and Its People: Practice Questions and Answers',
    description:
      'Free practice questions on Australian history, states and territories, national days and symbols, with answers and Our Common Bond page references.',
    intro:
      'Part 1 of the booklet introduces the country: its first inhabitants, how the nation formed, its states and territories, important days and national symbols.',
    covers: [
      'Aboriginal and Torres Strait Islander peoples',
      'European settlement, migration and federation',
      'States, territories and capital cities',
      'National days, flags, anthem and emblems',
    ],
    pages: 'pages 9–18',
  },
  {
    id: 'beliefs',
    slug: 'democratic-beliefs-rights-liberties',
    part: 2,
    name: 'Democratic beliefs, rights and liberties',
    short: 'Democracy, freedoms, equality and citizens’ responsibilities.',
    title: 'Democratic Beliefs, Rights and Liberties: Practice Questions',
    description:
      'Free practice questions on Australian democracy, freedoms, equality and the responsibilities and privileges of citizens, with answers explained.',
    intro:
      'Part 2 explains the ideas behind Australian public life: parliamentary democracy, the rule of law, personal freedoms, equality, and what citizenship asks of you and offers you.',
    covers: [
      'Parliamentary democracy and the rule of law',
      'Freedom of speech, association and religion',
      'Equality and a “fair go”',
      'Responsibilities and privileges of citizens',
    ],
    pages: 'pages 20–24',
  },
  {
    id: 'government',
    slug: 'government-and-law',
    part: 3,
    name: 'Government and the law in Australia',
    short: 'The Constitution, parliament, levels of government and courts.',
    title: 'Government and Law in Australia: Practice Questions',
    description:
      'Free practice questions on the Australian Constitution, parliament, leaders, three levels of government and the courts, with answers explained.',
    intro:
      'Part 3 covers how Australia is governed: voting, the Constitution, the separation of powers, parliament and its leaders, the levels of government and the legal system.',
    covers: [
      'Voting, referendums and the Constitution',
      'Legislative, executive and judicial power',
      'Parliament, leaders and levels of government',
      'How laws are made and enforced',
    ],
    pages: 'pages 26–34',
  },
  {
    id: 'values',
    slug: 'australian-values',
    part: 4,
    name: 'Australian values',
    short: 'You need all five of these right to pass the test.',
    title: 'Australian Values Questions: Free Practice With Answers',
    description:
      'Practise Australian values questions free. All 5 values questions must be correct to pass the citizenship test. Answers include booklet page references.',
    intro:
      'Part 4 is the one to know thoroughly. The test includes five Australian values questions and every one must be answered correctly, whatever your overall score.',
    covers: [
      'The rule of law and freedom of speech',
      'Freedom of religion and association',
      'Equality, a fair go and mutual respect',
      'Participation, English and community safety',
    ],
    pages: 'pages 36–41',
  },
];

export const topicPath = (topic: Topic) => `/practice/${topic.slug}/`;
