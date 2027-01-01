import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';

import { MatchView } from '@/components/MatchView';
import { Body, Button, Card, Field, Row, Screen, Title, useScale } from '@/components/ui';
import { categories, categoryGroups } from '@/game/bank';
import { MatchConfig, maxTurnsPerPlayer, MIN_PLAYERS_FOR_PARTY_CARDS } from '@/game/rules';
import {
  loadPartySettings,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  PartySettings,
  PER_PLAYER_CHOICES,
  savePartySettings,
} from '@/game/storage';

export default function PartyScreen() {
  const [settings, setSettings] = useState<PartySettings | null>(null);
  const [group, setGroup] = useState(categoryGroups[0]);
  const [config, setConfig] = useState<MatchConfig | null>(null);
  const { size } = useScale();

  useEffect(() => {
    loadPartySettings().then(setSettings);
  }, []);
  useEffect(() => {
    if (settings) savePartySettings(settings);
  }, [settings]);

  if (config) return <MatchView config={config} onExit={() => setConfig(null)} />;
  if (!settings) return <Screen>{null}</Screen>;

  const { names, questionsPerPlayer, cardsEnabled } = settings;
  const selected = new Set(settings.categories);
  const update = (changes: Partial<PartySettings>) => setSettings({ ...settings, ...changes });
  const inGroup = categories.filter((category) => category.group === group);
  const cardsAvailable = names.length >= MIN_PLAYERS_FOR_PARTY_CARDS;
  const perPlayer = Math.min(questionsPerPlayer, maxTurnsPerPlayer(settings.categories, names.length));

  const toggle = (categoryNames: string[], enabled: boolean) => {
    const next = new Set(selected);
    for (const name of categoryNames) {
      if (enabled) next.add(name);
      else next.delete(name);
    }
    update({ categories: [...next] });
  };

  const start = () =>
    setConfig({
      mode: 'party',
      players: names.map((name, index) => name.trim() || `Jogador ${index + 1}`),
      totalTurns: perPlayer * names.length,
      cardsEnabled,
      categories: settings.categories,
    });

  return (
    <Screen top>
      <Title>Quiz com amigos</Title>
      <Card>
        <Row>
          <Body bold>Quem vai jogar</Body>
          {names.length < MAX_PLAYERS && <Button label="+ Adicionar pessoa" onPress={() => update({ names: [...names, ''] })} />}
        </Row>
        <Row>
          {names.map((name, index) => (
            <Row key={index}>
              <Field
                accessibilityLabel={`Nome da pessoa ${index + 1}`}
                placeholder={`Jogador ${index + 1}`}
                maxLength={MAX_NAME_LENGTH}
                value={name}
                onChangeText={(value) => update({ names: names.map((old, position) => (position === index ? value : old)) })}
              />
              {names.length > 2 && (
                <Button
                  label="✕"
                  accessibilityLabel={`Remover pessoa ${index + 1}`}
                  onPress={() => update({ names: names.filter((_, position) => position !== index) })}
                />
              )}
            </Row>
          ))}
        </Row>

        <Body bold>Categorias</Body>
        <Row>
          {categoryGroups.map((item) => (
            <Button key={item} label={item} selected={item === group} onPress={() => setGroup(item)} />
          ))}
        </Row>
        {/* Altura fixa: trocar de aba não move o resto da tela. */}
        <ScrollView key={group} nestedScrollEnabled style={{ height: size(200) }}>
          <Row>
            {inGroup.map((category) => {
              const checked = selected.has(category.name);
              return (
                <Button
                  key={category.name}
                  label={`${category.name} (${category.questions.length})`}
                  accessibilityLabel={category.name}
                  selected={checked}
                  onPress={() => toggle([category.name], !checked)}
                />
              );
            })}
          </Row>
        </ScrollView>
        <Row>
          <Button label="Marcar aba toda" onPress={() => toggle(inGroup.map((category) => category.name), true)} />
          <Button label="Desmarcar aba" onPress={() => toggle(inGroup.map((category) => category.name), false)} />
          <Button label="Desmarcar tudo" onPress={() => update({ categories: [] })} />
        </Row>

        <Body bold>Perguntas por pessoa</Body>
        <Row>
          {PER_PLAYER_CHOICES.map((value) => (
            <Button key={value} label={String(value)} selected={value === questionsPerPlayer} onPress={() => update({ questionsPerPlayer: value })} />
          ))}
          <Button
            label={cardsAvailable ? `Cartas: ${cardsEnabled ? 'ligadas' : 'desligadas'}` : 'Cartas: a partir de 3 pessoas'}
            selected={cardsAvailable && cardsEnabled}
            disabled={!cardsAvailable}
            onPress={() => update({ cardsEnabled: !cardsEnabled })}
          />
        </Row>
        <Body bold center>
          {perPlayer < 1 ? 'Escolha mais categorias para começar.' : `${selected.size} categorias · ${perPlayer} perguntas por pessoa`}
        </Body>
        <Button variant="primary" label="Começar 🥂" disabled={perPlayer < 1} onPress={start} />
        <Button label="Voltar" onPress={() => router.replace('/')} />
      </Card>
    </Screen>
  );
}
