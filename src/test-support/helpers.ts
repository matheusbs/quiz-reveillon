import { answerQuestion, createMatch, emptyHistory, History, Match, nextTurn, resolveCard } from '@/game/match';
import type { MatchConfig } from '@/game/rules';

export function config(overrides: Partial<MatchConfig> = {}): MatchConfig {
  return {
    mode: 'party',
    players: ['Ana', 'Bia', 'Caio'],
    totalTurns: 6,
    cardsEnabled: false,
    categories: ['Frieren'],
    ...overrides,
  };
}

export const newMatch = (overrides: Partial<MatchConfig> = {}, history: History = emptyHistory) =>
  createMatch(config(overrides), history);

export const right = (match: Match) => answerQuestion(match, match.turn!.question.correct);
export const wrong = (match: Match, position = 0) =>
  answerQuestion(match, match.turn!.options.filter((option) => option !== match.turn!.question.correct)[position]);

/** Joga até o fim acertando tudo e ignorando as cartas. */
export function playToEnd(match: Match) {
  const prompts: string[] = [];
  let cards = 0;
  while (match.phase !== 'result') {
    if (match.phase === 'card') {
      cards++;
      match = resolveCard(match, null, 0);
    } else {
      prompts.push(match.turn!.question.id);
      match = nextTurn(right(match));
    }
  }
  return { match, prompts, cards };
}
