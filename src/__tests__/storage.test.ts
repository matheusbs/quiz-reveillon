import AsyncStorage from '@react-native-async-storage/async-storage';

import { defaultPartySettings, loadHistory, loadPartySettings, saveHistory, savePartySettings } from '@/game/storage';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

it('começa com histórico vazio e configuração padrão', async () => {
  expect(await loadHistory('couple')).toEqual({ questions: [], cards: [] });
  expect(await loadPartySettings()).toEqual(defaultPartySettings());
});

it('recupera o que foi salvo, separado por modo', async () => {
  await saveHistory('couple', { questions: ['a'], cards: ['b'] });
  expect(await loadHistory('couple')).toEqual({ questions: ['a'], cards: ['b'] });
  expect(await loadHistory('party')).toEqual({ questions: [], cards: [] });
});

it.each(['{quebrado', 'null', '5', '"texto"', '{"questions":5,"cards":{}}'])(
  'ignora o histórico inválido %p',
  async (stored) => {
    await AsyncStorage.setItem('history:couple', stored);
    expect(await loadHistory('couple')).toEqual({ questions: [], cards: [] });
  },
);

it('limita nomes, pessoas e valores de uma configuração adulterada', async () => {
  await AsyncStorage.setItem(
    'settings:party',
    JSON.stringify({ names: Array(20).fill('x'.repeat(100)), categories: ['Frieren', 'Falsa', 3], questionsPerPlayer: 9999 }),
  );
  const settings = await loadPartySettings();
  expect(settings.names).toHaveLength(8);
  expect(settings.names[0]).toHaveLength(20);
  expect(settings.categories).toEqual(['Frieren']);
  expect(settings.questionsPerPlayer).toBe(5);
});

it('mantém a escolha de nenhuma categoria e exige ao menos duas pessoas', async () => {
  await savePartySettings({ ...defaultPartySettings(), names: ['só eu'], categories: [] });
  const settings = await loadPartySettings();
  expect(settings.categories).toEqual([]);
  expect(settings.names).toEqual(['', '']);
});

it('continua funcionando quando o armazenamento falha', async () => {
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('bloqueado'));
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));
  expect(await loadHistory('party')).toEqual({ questions: [], cards: [] });
  await expect(saveHistory('party', { questions: [], cards: [] })).resolves.toBeUndefined();
});
