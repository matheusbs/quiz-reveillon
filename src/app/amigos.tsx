import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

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
  const { isWide, size } = useScale();
  const { height } = useWindowDimensions();
  // Altura fixa: a janela não muda ao trocar de aba, e sobra fundo em volta dela.
  const listHeight = isWide ? Math.min(size(260), height * 0.48) : Math.min(size(210), height * 0.22);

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

  const players = (
    <View style={{ gap: size(6) }}>
      <View style={styles.header}>
        <Body bold>Quem vai jogar</Body>
        {names.length < MAX_PLAYERS && <Button label="+ Adicionar pessoa" onPress={() => update({ names: [...names, ''] })} />}
      </View>
      <View style={[styles.names, { gap: size(6) }]}>
        {names.map((name, index) => (
          <View key={index} style={[styles.name, { gap: size(4) }]}>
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
          </View>
        ))}
      </View>
    </View>
  );

  const categoryPicker = (
    <View style={{ gap: size(6) }}>
      <Row>
        {categoryGroups.map((item) => (
          <Button key={item} label={item} selected={item === group} onPress={() => setGroup(item)} style={styles.stretch} />
        ))}
      </Row>
      <View style={{ height: listHeight }}>
        <ScrollView key={group} nestedScrollEnabled style={StyleSheet.absoluteFill}>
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
                  style={styles.stretch}
                />
              );
            })}
          </Row>
        </ScrollView>
      </View>
      <Row>
        <Button label="Marcar aba" onPress={() => toggle(inGroup.map((category) => category.name), true)} style={styles.stretch} />
        <Button label="Desmarcar aba" onPress={() => toggle(inGroup.map((category) => category.name), false)} style={styles.stretch} />
        <Button label="Desmarcar tudo" onPress={() => update({ categories: [] })} style={styles.stretch} />
      </Row>
    </View>
  );

  const controls = (
    <View style={{ gap: size(6) }}>
      <Body bold>Perguntas por pessoa</Body>
      <Row>
        {PER_PLAYER_CHOICES.map((value) => (
          <Button key={value} label={String(value)} selected={value === questionsPerPlayer} onPress={() => update({ questionsPerPlayer: value })} style={styles.stretch} />
        ))}
      </Row>
      <Button
        label={cardsAvailable ? `Cartas: ${cardsEnabled ? 'ligadas' : 'desligadas'}` : 'Cartas: a partir de 3 pessoas'}
        selected={cardsAvailable && cardsEnabled}
        disabled={!cardsAvailable}
        onPress={() => update({ cardsEnabled: !cardsEnabled })}
      />
      <Body bold center>
        {perPlayer < 1 ? 'Escolha mais categorias para começar.' : `${selected.size} categorias · ${perPlayer} perguntas por pessoa`}
      </Body>
      <Row>
        <Button label="Voltar" onPress={() => router.replace('/')} />
        <Button variant="primary" label="Começar 🥂" disabled={perPlayer < 1} onPress={start} style={styles.stretch} />
      </Row>
    </View>
  );

  return (
    <Screen maxWidth={isWide ? 800 : 640}>
      <Title>Quiz com amigos</Title>
      <Card style={[styles.card, isWide && styles.columns]}>
        {isWide ? (
          <>
            <View style={[styles.side, { gap: size(8) }]}>
              {players}
              {controls}
            </View>
            <View style={styles.main}>{categoryPicker}</View>
          </>
        ) : (
          <>
            {players}
            {categoryPicker}
            {controls}
          </>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { justifyContent: 'flex-start' },
  columns: { flexDirection: 'row' },
  side: { flex: 2, justifyContent: 'space-between' },
  main: { flex: 3 },
  stretch: { flexGrow: 1 },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  names: { flexDirection: 'row', flexWrap: 'wrap' },
  name: { flexGrow: 1, flexBasis: '45%', flexDirection: 'row', alignItems: 'center' },
});
