import { router } from 'expo-router';
import { useState } from 'react';

import { MatchView } from '@/components/MatchView';
import { Body, Button, Card, Field, Row, Screen, Title } from '@/components/ui';
import type { MatchConfig } from '@/game/rules';
import { MAX_NAME_LENGTH } from '@/game/storage';

const LENGTHS = [
  { turns: 12, label: 'Rápida (12)' },
  { turns: 20, label: 'Normal (20)' },
  { turns: 32, label: 'Longa (32)' },
];

export default function CoupleScreen() {
  const [names, setNames] = useState(['', '']);
  const [totalTurns, setTotalTurns] = useState(20);
  const [config, setConfig] = useState<MatchConfig | null>(null);

  if (config) return <MatchView config={config} onExit={() => setConfig(null)} />;

  const rename = (index: number, value: string) =>
    setNames((current) => current.map((name, position) => (position === index ? value : name)));

  const start = () =>
    setConfig({
      mode: 'couple',
      players: names.map((name, index) => name.trim() || ['Jogador 1', 'Jogadora 2'][index]),
      totalTurns,
      cardsEnabled: true,
      categories: [],
    });

  return (
    <Screen>
      <Title>Duelo do casal</Title>
      <Card style={{ justifyContent: 'space-evenly' }}>
        <Body bold>Quem gosta de Berserk e Solo Leveling</Body>
        <Row>
          <Field accessibilityLabel="Seu nome" placeholder="Seu nome" maxLength={MAX_NAME_LENGTH} value={names[0]} onChangeText={(value) => rename(0, value)} />
        </Row>
        <Body bold>Quem gosta de Frieren e Your Name</Body>
        <Row>
          <Field accessibilityLabel="Nome dela" placeholder="Nome dela" maxLength={MAX_NAME_LENGTH} value={names[1]} onChangeText={(value) => rename(1, value)} />
        </Row>
        <Row>
          {LENGTHS.map(({ turns, label }) => (
            <Button key={turns} label={label} selected={turns === totalTurns} onPress={() => setTotalTurns(turns)} />
          ))}
        </Row>
        <Body>Errou? O outro pode roubar por 1 ponto. O tema favorito do seu amor vale 2 pontos.</Body>
        <Button variant="primary" label="Começar o duelo 🥂" onPress={start} />
        <Button label="Voltar" onPress={() => router.replace('/')} />
      </Card>
    </Screen>
  );
}
