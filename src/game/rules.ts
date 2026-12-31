import { categories, questionsOf } from './bank';

export type MatchConfig = {
  mode: 'couple' | 'party';
  players: string[];
  totalTurns: number;
  cardsEnabled: boolean;
  /** Categorias escolhidas pelo grupo (usadas apenas no modo "party"). */
  categories: string[];
};

const FAVORITES = [
  ['Berserk', 'Solo Leveling', 'Tensei Slime'],
  ['Frieren', 'Your Name', 'Diários de uma Apotecária'],
];
const CINEMA = [
  ['Kill Bill', 'Harry Potter', 'Senhor dos Anéis', 'Natal'],
  ['Filmes de romance', 'Harry Potter', 'Senhor dos Anéis', 'Natal'],
];
const SHARED_ANIMES = [
  'One Piece', 'Hunter x Hunter', 'Jujutsu Kaisen', 'Attack on Titan', 'FMA Brotherhood',
  'Gachiakuta', 'Mushoku Tensei', 'Naruto', 'Sakamoto Days', 'Dandadan', 'Mashle',
  'Kaiju No. 8', 'Ranma 1/2', 'Demon Slayer',
];
export const COUPLE_CATEGORIES = [...new Set([...FAVORITES.flat(), ...SHARED_ANIMES, ...CINEMA.flat()])];

const COUPLE_PLAN = [
  'own', 'anime', 'partner', 'cinema', 'anime', 'own', 'cinema', 'partner', 'anime', 'cinema',
] as const;

/** Categorias preferidas para o turno e categorias de reserva quando elas se esgotam. */
export function categoriesForTurn(config: MatchConfig, turn: number) {
  if (config.mode === 'party') {
    const known = new Set(categories.map((category) => category.name));
    const selected = config.categories.filter((name) => known.has(name));
    return { preferred: selected, fallback: selected };
  }
  const player = turn % 2;
  const slot = COUPLE_PLAN[Math.floor(turn / 2) % COUPLE_PLAN.length];
  const preferred = {
    own: FAVORITES[player],
    partner: FAVORITES[1 - player],
    cinema: CINEMA[player],
    anime: SHARED_ANIMES,
  }[slot];
  return { preferred, fallback: COUPLE_CATEGORIES };
}

/** Acertar o tema favorito do seu amor vale o mesmo que qualquer acerto no modo "party". */
export function pointsFor(config: MatchConfig, category: string, player: number): number {
  if (config.mode === 'party') return 2;
  return FAVORITES[1 - player].includes(category) ? 2 : 1;
}

export function cardSchedule(config: MatchConfig) {
  if (config.mode === 'couple') return { everyTurns: 8, cardsPerStop: 2 };
  return { everyTurns: config.players.length * 2, cardsPerStop: 1 };
}

export function maxTurnsPerPlayer(categoryNames: string[], playerCount: number): number {
  return Math.floor(questionsOf(categoryNames).length / playerCount);
}
