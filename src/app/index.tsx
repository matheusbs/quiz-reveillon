import { router } from 'expo-router';
import Head from 'expo-router/head';
import { View } from 'react-native';

import { Body, Button, Card, Screen, Title, useScale } from '@/components/ui';

export default function HomeScreen() {
  const { isWide, size } = useScale();
  return (
    <Screen>
      <Head>
        <title>Quiz de Réveillon</title>
        <meta name="description" content="Quiz de animes, filmes, séries, jogos e músicas para jogar em casal ou em grupo." />
      </Head>
      <Title>Quiz de Réveillon</Title>
      <Card>
        <Body center>Todos jogam no mesmo aparelho, cada um na sua vez.</Body>
        <View style={{ flexDirection: isWide ? 'row' : 'column', gap: size(12) }}>
          <Button variant="primary" label="Duelo do casal" style={isWide && { flex: 1 }} onPress={() => router.push('/casal')} />
          <Button variant="primary" label="Quiz com amigos" style={isWide && { flex: 1 }} onPress={() => router.push('/amigos')} />
        </View>
      </Card>
    </Screen>
  );
}
