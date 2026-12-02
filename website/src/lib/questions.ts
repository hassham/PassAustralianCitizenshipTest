// Build-time access to the app's own data, so the app and the site cannot drift.
import raw from '../../../assets/data/questions.json';
import rawConfig from '../../../assets/data/exam_config.json';
import featured from '../data/featured.json';
import { buildWebBank, type TopicId } from './bank.ts';
import { toExamConfig } from './exam.ts';

export const webQuestions = buildWebBank(raw, featured);
export const examConfig = toExamConfig(rawConfig);

/** Size of the full bank inside the app. */
export const appQuestionCount: number = raw.questions.length;
export const webQuestionCount: number = webQuestions.length;

export const questionsFor = (topic: TopicId) => webQuestions.filter((q) => q.topic === topic);
export const appCountFor = (topic: TopicId) =>
  raw.questions.filter((q) => q.categoryId === topic).length;
