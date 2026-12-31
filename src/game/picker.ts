import { Question, questionsOf } from './bank';
import { pickOne, Random } from './random';

type PickOptions = {
  preferred: string[];
  fallback: string[];
  /** Perguntas já feitas neste aparelho, em qualquer partida. */
  history: string[];
  /** Perguntas já feitas na partida atual: nunca se repetem dentro dela. */
  inMatch: string[];
  /** Sorteia a categoria antes, para as categorias pequenas também aparecerem. */
  balanceCategories: boolean;
  random: Random;
};

export function pickQuestion(options: PickOptions): { question: Question; history: string[] } {
  const { preferred, fallback, inMatch, balanceCategories, random } = options;
  const seen = new Set(options.history);
  const playedNow = new Set(inMatch);
  const unseen = (names: string[]) =>
    questionsOf(names).filter((question) => !seen.has(question.id) && !playedNow.has(question.id));

  let pool = unseen(preferred);
  if (pool.length === 0) pool = unseen(fallback);
  if (pool.length === 0) {
    // Tudo já saiu: recicla o banco de reserva, preservando o que é desta partida.
    for (const question of questionsOf(fallback)) seen.delete(question.id);
    pool = unseen(preferred);
    if (pool.length === 0) pool = unseen(fallback);
  }
  if (pool.length === 0) throw new Error('Não há perguntas disponíveis para as categorias escolhidas.');

  if (balanceCategories) {
    const category = pickOne([...new Set(pool.map((question) => question.category))], random);
    pool = pool.filter((question) => question.category === category);
  }
  const question = pickOne(pool, random);
  return { question, history: [...seen, question.id] };
}
