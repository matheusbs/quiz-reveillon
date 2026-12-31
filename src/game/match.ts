import { cardDecks, Question } from './bank';
import { pickQuestion } from './picker';
import { Random, shuffle } from './random';
import { cardSchedule, categoriesForTurn, MatchConfig, pointsFor, shuffledOrder } from './rules';

export type History = { questions: string[]; cards: string[] };

export type Turn = {
  question: Question;
  options: string[];
  points: number;
  wrongPicks: string[];
  stealing: boolean;
  finished: boolean;
  /** Quem pontuou; null enquanto não houver acerto. */
  winner: number | null;
  awarded: number;
};

export type Match = {
  config: MatchConfig;
  scores: number[];
  turnIndex: number;
  phase: 'question' | 'card' | 'result';
  turn: Turn | null;
  card: { target: number; text: string } | null;
  cardDeck: string[];
  /** Sequência de temas, embaralhada ao criar a partida. */
  order: string[];
  cardsShown: number;
  playedIds: string[];
  history: History;
};

export const emptyHistory: History = { questions: [], cards: [] };

/** Quem pode responder agora: o dono do turno ou, no roubo, o próximo jogador. */
export function answeringPlayer(match: Match): number {
  const owner = match.turnIndex % match.config.players.length;
  return match.turn?.stealing ? (owner + 1) % match.config.players.length : owner;
}

export function createMatch(config: MatchConfig, history: History, random: Random = Math.random): Match {
  const deck = cardDecks[config.mode];
  const seen = new Set(history.cards);
  const cardDeck = [
    ...shuffle(deck.filter((card) => !seen.has(card)), random),
    ...shuffle(deck.filter((card) => seen.has(card)), random),
  ];
  return proceed(
    {
      config,
      scores: config.players.map(() => 0),
      turnIndex: 0,
      phase: 'question',
      turn: null,
      card: null,
      cardDeck,
      order: shuffledOrder(config, random),
      cardsShown: 0,
      playedIds: [],
      history,
    },
    random,
  );
}

/** Decide o que vem a seguir no turno atual: resultado, carta ou pergunta. */
function proceed(match: Match, random: Random): Match {
  const { config, turnIndex } = match;
  if (turnIndex >= config.totalTurns) return { ...match, phase: 'result', turn: null, card: null };

  const schedule = cardSchedule(config);
  if (schedule && match.cardsShown < Math.floor(turnIndex / schedule.everyTurns) * schedule.cardsPerStop) {
    return showCard(match);
  }

  const { preferred, fallback } = categoriesForTurn(config, turnIndex, match.order);
  const picked = pickQuestion({
    preferred,
    fallback,
    history: match.history.questions,
    inMatch: match.playedIds,
    balanceCategories: config.mode === 'party',
    random,
  });
  const { question } = picked;
  return {
    ...match,
    phase: 'question',
    card: null,
    playedIds: [...match.playedIds, question.id],
    history: { ...match.history, questions: picked.history },
    turn: {
      question,
      options: shuffle([question.correct, ...question.wrong], random),
      points: pointsFor(config, question.category, turnIndex % config.players.length),
      wrongPicks: [],
      stealing: false,
      finished: false,
      winner: null,
      awarded: 0,
    },
  };
}

function showCard(match: Match): Match {
  const deck = cardDecks[match.config.mode];
  const text = match.cardDeck[match.cardsShown % match.cardDeck.length];
  const seen = [...match.history.cards.filter((card) => card !== text), text];
  return {
    ...match,
    phase: 'card',
    turn: null,
    card: { target: match.cardsShown % match.config.players.length, text },
    cardsShown: match.cardsShown + 1,
    history: { ...match.history, cards: seen.length >= deck.length ? [text] : seen },
  };
}

export function answerQuestion(match: Match, option: string): Match {
  const { turn } = match;
  const ignored = match.phase !== 'question' || !turn || turn.finished;
  if (ignored || !turn.options.includes(option) || turn.wrongPicks.includes(option)) return match;

  if (option === turn.question.correct) {
    const winner = answeringPlayer(match);
    const awarded = turn.stealing ? 1 : turn.points;
    return {
      ...match,
      scores: addPoints(match.scores, winner, awarded),
      turn: { ...turn, finished: true, winner, awarded },
    };
  }
  const wrongPicks = [...turn.wrongPicks, option];
  return { ...match, turn: { ...turn, wrongPicks, stealing: true, finished: turn.stealing } };
}

export function nextTurn(match: Match, random: Random = Math.random): Match {
  if (match.phase !== 'question' || !match.turn?.finished) return match;
  return proceed({ ...match, turnIndex: match.turnIndex + 1 }, random);
}

export function resolveCard(
  match: Match,
  winner: number | null,
  points: number,
  random: Random = Math.random,
): Match {
  if (match.phase !== 'card') return match;
  const scores = winner === null ? match.scores : addPoints(match.scores, winner, points);
  return proceed({ ...match, scores }, random);
}

export function ranking(match: Match): { player: number; score: number; place: number }[] {
  const sorted = match.scores
    .map((score, player) => ({ player, score }))
    .sort((first, second) => second.score - first.score);
  return sorted.map((entry) => ({
    ...entry,
    place: sorted.findIndex((other) => other.score === entry.score) + 1,
  }));
}

function addPoints(scores: number[], player: number, points: number): number[] {
  return scores.map((score, index) => (index === player ? score + points : score));
}
