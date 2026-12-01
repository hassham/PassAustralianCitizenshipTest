// Turns the app's question bank into the small, public web set.
// Only the fields the website shows are copied. The per-option "incorrect"
// explanations are deliberately left behind: they are templated.

export type TopicId = 'people' | 'beliefs' | 'government' | 'values';

export interface WebOption {
  id: string;
  text: string;
  correct: boolean;
}

export interface WebQuestion {
  id: string;
  topic: TopicId;
  text: string;
  isValues: boolean;
  options: WebOption[];
  explanation: string;
  /** Booklet page reference, for example "page 36" or "pages 10–11". */
  reference: string;
}

export interface FeaturedList {
  verifiedAgainstBooklet: string | null;
  topics: Record<string, string[]>;
}

interface RawOption {
  id: string;
  text: string;
  isCorrect: boolean;
  displayOrder: number;
}

interface RawQuestion {
  id: string;
  status: string;
  text: string;
  categoryId: string;
  isAustralianValuesQuestion: boolean;
  overallExplanation: string;
  options: RawOption[];
  sourceReferences: { pageStart: number; pageEnd: number }[];
}

export function formatReference(pageStart: number, pageEnd: number): string {
  return pageStart === pageEnd ? `page ${pageStart}` : `pages ${pageStart}–${pageEnd}`;
}

/** Throws when the list and the bank disagree, so a bad build never ships. */
export function buildWebBank(
  raw: { questions: unknown[] },
  featured: FeaturedList,
): WebQuestion[] {
  const byId = new Map((raw.questions as RawQuestion[]).map((q) => [q.id, q]));
  const seen = new Set<string>();
  const result: WebQuestion[] = [];

  for (const [topic, shortIds] of Object.entries(featured.topics)) {
    for (const shortId of shortIds) {
      const id = `question-${shortId}`;
      const question = byId.get(id);
      if (!question) throw new Error(`Featured question ${id} is not in the bank.`);
      if (seen.has(id)) throw new Error(`Featured question ${id} is listed twice.`);
      if (question.status !== 'approved') throw new Error(`${id} is not approved.`);
      if (question.categoryId !== topic) {
        throw new Error(`${id} belongs to ${question.categoryId}, not ${topic}.`);
      }
      if (question.options.filter((o) => o.isCorrect).length !== 1) {
        throw new Error(`${id} needs exactly one correct option.`);
      }
      const source = question.sourceReferences[0];
      if (!source) throw new Error(`${id} has no booklet reference.`);

      seen.add(id);
      result.push({
        id,
        topic: topic as TopicId,
        text: question.text,
        isValues: question.isAustralianValuesQuestion,
        options: [...question.options]
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map((o) => ({ id: o.id, text: o.text, correct: o.isCorrect })),
        explanation: question.overallExplanation,
        reference: formatReference(source.pageStart, source.pageEnd),
      });
    }
  }
  return result;
}
