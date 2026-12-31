import rawCards from '@/data/cards.json';
import rawCategories from '@/data/questions.json';

export type Question = {
  id: string;
  category: string;
  prompt: string;
  correct: string;
  wrong: string[];
};

export type Category = { name: string; group: string; questions: Question[] };

export const categories: Category[] = rawCategories.map(({ name, group, questions }) => ({
  name,
  group,
  questions: questions.map(([prompt, correct, ...wrong]) => ({
    id: `${name}|${prompt}`,
    category: name,
    prompt,
    correct,
    wrong,
  })),
}));

export const categoryByName = new Map(categories.map((category) => [category.name, category]));
export const categoryGroups = [...new Set(categories.map((category) => category.group))];
export const cardDecks = rawCards;

export function questionsOf(categoryNames: string[]): Question[] {
  return categoryNames.flatMap((name) => categoryByName.get(name)?.questions ?? []);
}
