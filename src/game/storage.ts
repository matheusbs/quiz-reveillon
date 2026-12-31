import AsyncStorage from '@react-native-async-storage/async-storage';

import { categoryByName } from './bank';
import type { History } from './match';
import type { MatchConfig } from './rules';

export const MAX_PLAYERS = 8;
export const MAX_NAME_LENGTH = 20;

export type PartySettings = {
  names: string[];
  categories: string[];
  questionsPerPlayer: number;
  cardsEnabled: boolean;
};

export const PER_PLAYER_CHOICES = [3, 5, 8, 10];

export function defaultPartySettings(): PartySettings {
  return { names: ['', ''], categories: [...categoryByName.keys()], questionsPerPlayer: 5, cardsEnabled: true };
}

// O conteúdo salvo pode estar corrompido ou ter sido editado: nada é usado sem conferir o formato.
async function read(key: string): Promise<Record<string, unknown>> {
  try {
    const value: unknown = JSON.parse((await AsyncStorage.getItem(key)) ?? 'null');
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function write(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sem espaço ou armazenamento bloqueado: o jogo continua, apenas sem memória.
  }
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

export async function loadHistory(mode: MatchConfig['mode']): Promise<History> {
  const stored = await read(`history:${mode}`);
  return { questions: strings(stored.questions), cards: strings(stored.cards) };
}

export function saveHistory(mode: MatchConfig['mode'], history: History): Promise<void> {
  return write(`history:${mode}`, history);
}

export async function loadPartySettings(): Promise<PartySettings> {
  const stored = await read('settings:party');
  const defaults = defaultPartySettings();
  const names = strings(stored.names)
    .slice(0, MAX_PLAYERS)
    .map((name) => name.slice(0, MAX_NAME_LENGTH));
  return {
    names: names.length >= 2 ? names : defaults.names,
    categories: Array.isArray(stored.categories)
      ? strings(stored.categories).filter((name) => categoryByName.has(name))
      : defaults.categories,
    questionsPerPlayer: PER_PLAYER_CHOICES.includes(stored.questionsPerPlayer as number)
      ? (stored.questionsPerPlayer as number)
      : defaults.questionsPerPlayer,
    cardsEnabled: stored.cardsEnabled !== false,
  };
}

export function savePartySettings(settings: PartySettings): Promise<void> {
  return write('settings:party', settings);
}
