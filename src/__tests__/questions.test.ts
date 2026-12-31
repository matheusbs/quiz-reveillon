import { categories, questionsOf } from '@/game/bank';
import { COUPLE_CATEGORIES, maxTurnsPerPlayer } from '@/game/rules';

import { newMatch, playToEnd } from '@/test-support/helpers';

describe('banco de perguntas', () => {
  it('tem quatro alternativas diferentes e preenchidas em toda pergunta', () => {
    const broken = categories
      .flatMap((category) => category.questions)
      .filter((question) => {
        const options = [question.correct, ...question.wrong];
        return !question.prompt || options.length !== 4 || options.some((o) => !o) || new Set(options).size !== 4;
      });
    expect(broken).toEqual([]);
  });

  it('não tem perguntas com o mesmo identificador', () => {
    const ids = categories.flatMap((category) => category.questions.map((question) => question.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('contém todas as categorias usadas pelo modo casal', () => {
    const names = categories.map((category) => category.name);
    expect(COUPLE_CATEGORIES.filter((name) => !names.includes(name))).toEqual([]);
  });

  it('calcula o limite de perguntas por pessoa', () => {
    expect(maxTurnsPerPlayer([], 2)).toBe(0);
    expect(maxTurnsPerPlayer(['Mashle'], 2)).toBe(1);
    expect(maxTurnsPerPlayer(['Mashle'], 8)).toBe(0);
  });
});

describe('perguntas sem repetição', () => {
  it('não repete entre partidas seguidas enquanto houver inéditas', () => {
    const first = playToEnd(newMatch({ totalTurns: 9 }));
    const second = playToEnd(newMatch({ totalTurns: 9 }, first.match.history));
    expect(new Set([...first.prompts, ...second.prompts]).size).toBe(18);
  });

  it('recicla a categoria quando ela se esgota, sem repetir dentro da partida', () => {
    const everything = questionsOf(['Frieren']).map((question) => question.id);
    const { prompts } = playToEnd(newMatch({ totalTurns: everything.length }, { questions: everything, cards: [] }));
    expect(new Set(prompts).size).toBe(everything.length);
  });

  it('fica somente nas categorias escolhidas pelo grupo', () => {
    const { prompts } = playToEnd(newMatch({ categories: ['Mashle', 'Naruto'], totalTurns: 9 }));
    expect(prompts.every((id) => id.startsWith('Mashle|') || id.startsWith('Naruto|'))).toBe(true);
  });
});
