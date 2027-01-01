import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { answeringPlayer, answerQuestion, createMatch, Match, nextTurn, ranking, resolveCard } from '@/game/match';
import type { MatchConfig } from '@/game/rules';
import { loadHistory, saveHistory } from '@/game/storage';

import { Body, Button, Card, colors, Row, Screen, Title, useScale } from './ui';
import { useWebKeys } from './useWebKeys';

const PRIZES = [
  '🍿 Maratona à sua escolha',
  '💆 Massagem de 20 minutos',
  '🍝 Jantar feito por quem perdeu',
  '☕ Café da manhã na cama',
  '🤗 Cafuné sem prazo',
  '🧽 Um dia sem lavar louça',
];

export function MatchView({ config, onExit }: { config: MatchConfig; onExit: () => void }) {
  const { size } = useScale();
  const [match, setMatch] = useState<Match | null>(null);

  useEffect(() => {
    let active = true;
    loadHistory(config.mode).then((history) => {
      if (active) setMatch(createMatch(config, history));
    });
    return () => {
      active = false;
    };
  }, [config]);

  const history = match?.history;
  useEffect(() => {
    if (history) saveHistory(config.mode, history);
  }, [config.mode, history]);

  const answer = useCallback((option: string) => setMatch((current) => current && answerQuestion(current, option)), []);

  const onKey = useCallback(
    (key: string) => {
      const option = match?.turn?.options[Number(key) - 1];
      if (option) answer(option);
    },
    [match?.turn, answer],
  );
  useWebKeys(onKey);

  if (!match) return <Screen>{null}</Screen>;

  const { turn, card, phase } = match;
  const name = (player: number) => config.players[player];

  return (
    <Screen>
      <Scoreboard match={match} />

      {phase === 'question' && turn && (
        <Card>
          <Text numberOfLines={1} style={[styles.category, { fontSize: size(14) }]}>
            {turn.question.category}
          </Text>
          <Row>
            <Body bold>{turn.stealing ? 'Roubo: 1 pt' : `Vale ${turn.points} pt${turn.points > 1 ? 's' : ''}`}</Body>
            <Body>{`${match.turnIndex + 1} / ${config.totalTurns}`}</Body>
          </Row>
          <Body singleLine>{turn.finished ? 'Resposta' : `${turn.stealing ? 'Roubo' : 'Vez'} de ${name(answeringPlayer(match))}`}</Body>
          <View style={styles.question}>
            <QuestionText>{turn.question.prompt}</QuestionText>
          </View>
          <Options match={match} onAnswer={answer} />
          {/* Altura reservada para a mensagem e o botão: nada se move ao responder. */}
          <View accessibilityLiveRegion="polite" style={{ minHeight: size(42), justifyContent: 'center' }}>
            <Body bold center>{turnMessage(match)}</Body>
          </View>
          <View
            aria-hidden={!turn.finished}
            accessibilityElementsHidden={!turn.finished}
            importantForAccessibility={turn.finished ? 'auto' : 'no-hide-descendants'}
            style={{ opacity: turn.finished ? 1 : 0 }}>
            <Button
              variant="primary"
              disabled={!turn.finished}
              label={match.turnIndex + 1 >= config.totalTurns ? 'Ver resultado' : 'Próxima'}
              onPress={() => setMatch((current) => current && nextTurn(current))}
            />
          </View>
        </Card>
      )}

      {phase === 'card' && card && (
        <CardPrompt match={match} onResolve={(winner, points) => setMatch((current) => current && resolveCard(current, winner, points))} />
      )}

      {phase === 'result' && (
        <Result match={match} onRematch={() => setMatch(createMatch(config, match.history))} onExit={onExit} />
      )}
    </Screen>
  );
}

function turnMessage(match: Match): string {
  const { winner, awarded, finished, stealing } = match.turn!;
  const name = (player: number) => match.config.players[player];
  if (winner !== null) return `🎉 ${name(winner)} ganhou ${awarded} ponto${awarded > 1 ? 's' : ''}!`;
  if (finished) return 'Ninguém pontuou desta vez. 🎇';
  if (stealing) return `Ops! ${name(answeringPlayer(match))}, pode roubar por 1 ponto.`;
  return '';
}

function Scoreboard({ match }: { match: Match }) {
  const { size } = useScale();
  const active = match.phase === 'question' && !match.turn?.finished ? answeringPlayer(match) : -1;
  return (
    <Row>
      {match.scores.map((score, player) => (
        <View
          key={player}
          accessibilityLabel={`${match.config.players[player]}: ${score} pontos`}
          style={[styles.score, { padding: size(6), borderRadius: size(12) }, player === active && styles.scoreActive]}>
          <Body light center singleLine>
            {match.config.players[player]}
          </Body>
          <Text style={[styles.points, { fontSize: size(22) }]}>{score}</Text>
        </View>
      ))}
    </Row>
  );
}

function QuestionText({ children }: { children: string }) {
  const { size } = useScale();
  return <Text style={{ fontSize: size(28), fontWeight: '800', color: colors.ink, textAlign: 'center' }}>{children}</Text>;
}

function Options({ match, onAnswer }: { match: Match; onAnswer: (option: string) => void }) {
  const { isWide, size } = useScale();
  const turn = match.turn!;
  const perRow = isWide ? 2 : 1;
  const rows = Array.from({ length: Math.ceil(turn.options.length / perRow) }, (_, row) =>
    turn.options.slice(row * perRow, (row + 1) * perRow),
  );
  return (
    <View style={[styles.options, { gap: size(8) }]}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={[styles.optionRow, { gap: size(8), minHeight: size(44), maxHeight: size(120) }]}>
          {row.map((option, column) => {
            const wrong = turn.wrongPicks.includes(option);
            const correct = turn.finished && option === turn.question.correct;
            return (
              <Button
                key={option}
                variant="option"
                label={`${rowIndex * perRow + column + 1}. ${option}`}
                accessibilityLabel={option}
                tone={correct ? 'correct' : wrong ? 'wrong' : undefined}
                disabled={turn.finished || wrong}
                onPress={() => onAnswer(option)}
                style={styles.option}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

function CardPrompt({ match, onResolve }: { match: Match; onResolve: (winner: number | null, points: number) => void }) {
  const { config } = match;
  const { target, text } = match.card!;
  const couple = config.mode === 'couple';
  const targetName = config.players[target];
  const guesser = 1 - target;

  return (
    <Card>
      <Body bold center>{couple ? '💌 Carta do coração' : '💌 Carta da galera'}</Body>
      <QuestionText>{text.replace('{x}', targetName)}</QuestionText>
      {couple ? (
        <>
          <Body>{`${targetName} pensa na resposta em segredo. ${config.players[guesser]} diz o palpite e ${targetName} julga.`}</Body>
          <Button variant="primary" label={`Acertou! (+2 para ${config.players[guesser]})`} onPress={() => onResolve(guesser, 2)} />
          <Button label="Quase (+1)" onPress={() => onResolve(guesser, 1)} />
          <Button label="Errou feio" onPress={() => onResolve(null, 0)} />
        </>
      ) : (
        <>
          <Body>{`${targetName} pensa na resposta em segredo, os outros dão palpites. Quem chegou mais perto ganha +2.`}</Body>
          <Row>
            {config.players.map((player, index) =>
              index === target ? null : <Button key={index} label={player} onPress={() => onResolve(index, 2)} />,
            )}
          </Row>
          <Button label="Ninguém acertou" onPress={() => onResolve(null, 0)} />
        </>
      )}
    </Card>
  );
}

function Result({ match, onRematch, onExit }: { match: Match; onRematch: () => void; onExit: () => void }) {
  const [prizes, setPrizes] = useState<string[]>([]);
  const standings = ranking(match);
  const champions = standings.filter((entry) => entry.place === 1).map((entry) => match.config.players[entry.player]);
  const couple = match.config.mode === 'couple';
  // Em caso de empate, cada um do casal escolhe um vale.
  const maxPrizes = champions.length > 1 ? 2 : 1;

  const togglePrize = (prize: string) =>
    setPrizes((current) =>
      current.includes(prize) ? current.filter((item) => item !== prize) : [...current, prize].slice(-maxPrizes),
    );

  return (
    <Card>
      <Title>{champions.length > 1 ? `Empate: ${champions.join(' e ')}!` : `${champions[0]} venceu!`}</Title>
      {standings.map((entry) => (
        <Body key={entry.player} center>{`${entry.place}º ${match.config.players[entry.player]}: ${entry.score}`}</Body>
      ))}
      {couple && (
        <Row>
          {PRIZES.map((prize) => (
            <Button key={prize} label={prize} selected={prizes.includes(prize)} onPress={() => togglePrize(prize)} />
          ))}
        </Row>
      )}
      <Body bold center>Feliz Ano Novo! 🥂</Body>
      <Button variant="primary" label="Revanche" onPress={onRematch} />
      <Button label="Voltar" onPress={onExit} />
    </Card>
  );
}

const styles = StyleSheet.create({
  category: { alignSelf: 'flex-start', backgroundColor: colors.ruby, color: '#fff', fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  score: { flexGrow: 1, flexBasis: 100, borderWidth: 2, borderColor: '#ffffff30' },
  scoreActive: { borderColor: colors.gold, backgroundColor: '#f2c14e22' },
  points: { color: colors.gold, fontWeight: '900', textAlign: 'center' },
  question: { flexGrow: 1, justifyContent: 'center' },
  options: { flexGrow: 2 },
  optionRow: { flexGrow: 1, flexDirection: 'row' },
  option: { flex: 1 },
});
