import { answeringPlayer, answerQuestion, createMatch, emptyHistory, nextTurn, ranking, resolveCard } from '@/game/match';

import { config, newMatch, playToEnd, right, wrong } from '@/test-support/helpers';

describe('turnos e pontuação', () => {
  it('dá 2 pontos a quem acerta na própria vez e passa para a próxima pessoa', () => {
    const answered = right(newMatch());
    expect(answered.scores).toEqual([2, 0, 0]);
    expect(answeringPlayer(nextTurn(answered))).toBe(1);
  });

  it('permite que a próxima pessoa roube por 1 ponto', () => {
    const stealing = wrong(newMatch());
    expect(stealing.turn!.finished).toBe(false);
    expect(answeringPlayer(stealing)).toBe(1);
    expect(right(stealing).scores).toEqual([0, 1, 0]);
  });

  it('encerra o turno sem pontos quando o roubo também erra', () => {
    const match = wrong(wrong(newMatch()), 1);
    expect(match.turn!.finished).toBe(true);
    expect(match.turn!.winner).toBeNull();
    expect(match.scores).toEqual([0, 0, 0]);
  });

  it('a última pessoa da roda é roubada pela primeira', () => {
    const third = nextTurn(right(nextTurn(right(newMatch()))));
    expect(answeringPlayer(wrong(third))).toBe(0);
  });

  it('vale 2 pontos no modo casal quando o tema é o favorito do parceiro', () => {
    let match = newMatch({ mode: 'couple', players: ['Ele', 'Ela'], totalTurns: 20 });
    const points: number[] = [];
    while (match.phase !== 'result') {
      points.push(match.turn!.points);
      match = nextTurn(right(match));
    }
    // Em 20 turnos, 4 são do "território do parceiro", em qualquer ordem.
    expect(points.filter((value) => value === 2)).toHaveLength(4);
    expect(points.filter((value) => value === 1)).toHaveLength(16);
  });
});

describe('sorteio antes de começar', () => {
  const themes = (random: () => number) => {
    let match = createMatch(config({ categories: ['Frieren', 'Berserk', 'Naruto', 'Bleach'], totalTurns: 4 }), emptyHistory, random);
    const played: string[] = [];
    while (match.phase !== 'result') {
      played.push(match.turn!.question.category);
      match = nextTurn(right(match), random);
    }
    return played;
  };

  it('passa por todas as categorias escolhidas, em ordem que muda de uma partida para outra', () => {
    const first = themes(() => 0);
    const second = themes(() => 0.99);
    expect(new Set(first).size).toBe(4);
    expect(new Set(second).size).toBe(4);
    expect(first).not.toEqual(second);
  });
});

describe('entradas inválidas', () => {
  it.each([null, undefined, '', 'uma resposta que não existe'])('ignora a resposta %p', (option) => {
    const match = newMatch();
    expect(answerQuestion(match, option as unknown as string)).toBe(match);
  });

  it('não pontua duas vezes com toque repetido', () => {
    const answered = right(newMatch());
    expect(right(answered)).toBe(answered);
  });

  it('não avança antes de o turno terminar', () => {
    const match = newMatch();
    expect(nextTurn(match)).toBe(match);
  });

  it('ignora a resolução de carta quando não há carta', () => {
    const match = newMatch();
    expect(resolveCard(match, 0, 2)).toBe(match);
  });

  it('termina de imediato uma partida sem turnos', () => {
    expect(newMatch({ totalTurns: 0 }).phase).toBe('result');
  });

  it('avisa quando nenhuma categoria foi escolhida', () => {
    expect(() => newMatch({ categories: [] })).toThrow('Não há perguntas');
    expect(() => newMatch({ categories: ['Categoria inexistente'] })).toThrow('Não há perguntas');
  });
});

describe('cartas e resultado', () => {
  it('mostra uma carta a cada duas voltas e soma os pontos de quem acertou', () => {
    let match = newMatch({ totalTurns: 9, cardsEnabled: true });
    for (let turn = 0; turn < 6; turn++) match = nextTurn(right(match));
    expect(match.phase).toBe('card');
    const before = match.scores[1];
    const after = resolveCard(match, 1, 2);
    expect(after.scores[1]).toBe(before + 2);
    expect(after.phase).toBe('question');
  });

  it('no modo casal entrega uma carta para cada um', () => {
    const { cards } = playToEnd(newMatch({ mode: 'couple', players: ['Ele', 'Ela'], totalTurns: 12, cardsEnabled: true }));
    expect(cards).toBe(2);
  });

  it('não mostra carta da galera quando só há duas pessoas', () => {
    expect(playToEnd(newMatch({ players: ['Ana', 'Bia'], totalTurns: 12, cardsEnabled: true })).cards).toBe(0);
  });

  it('não mostra cartas quando desligadas', () => {
    expect(playToEnd(newMatch({ players: ['Ana', 'Bia'], totalTurns: 12 })).cards).toBe(0);
  });

  it('empata a colocação de quem tem a mesma pontuação', () => {
    const { match } = playToEnd(newMatch({ totalTurns: 4 }));
    expect(ranking(match).map((entry) => [entry.player, entry.place])).toEqual([[0, 1], [1, 2], [2, 2]]);
  });
});
