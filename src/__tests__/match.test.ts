import { answeringPlayer, answerQuestion, nextTurn, ranking, resolveCard } from '@/game/match';

import { newMatch, playToEnd, right, wrong } from '@/test-support/helpers';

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
    let match = newMatch({ mode: 'couple', players: ['Ele', 'Ela'], totalTurns: 6 });
    const points: number[] = [];
    while (match.phase !== 'result') {
      points.push(match.turn!.points);
      match = nextTurn(right(match));
    }
    // Turnos 5 e 6 são do "território do parceiro".
    expect(points.slice(4)).toEqual([2, 2]);
    expect(points[0]).toBe(1);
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
    let match = newMatch({ players: ['Ana', 'Bia'], totalTurns: 6, cardsEnabled: true });
    for (let turn = 0; turn < 4; turn++) match = nextTurn(right(match));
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

  it('não mostra cartas quando desligadas', () => {
    expect(playToEnd(newMatch({ players: ['Ana', 'Bia'], totalTurns: 12 })).cards).toBe(0);
  });

  it('empata a colocação de quem tem a mesma pontuação', () => {
    const { match } = playToEnd(newMatch({ totalTurns: 4 }));
    expect(ranking(match).map((entry) => [entry.player, entry.place])).toEqual([[0, 1], [1, 2], [2, 2]]);
  });
});
