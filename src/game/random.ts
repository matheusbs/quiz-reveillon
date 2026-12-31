/** Devolve um número em [0, 1). Os testes trocam por uma sequência previsível. */
export type Random = () => number;

export function pickOne<T>(items: T[], random: Random): T {
  return items[Math.floor(random() * items.length)];
}

export function shuffle<T>(items: T[], random: Random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}
