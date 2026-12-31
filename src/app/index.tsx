import { router } from 'expo-router';
import Head from 'expo-router/head';

import { Body, Button, Card, Screen, Title } from '@/components/ui';

export default function HomeScreen() {
  return (
    <Screen>
      <Head>
        <title>Quiz de Réveillon</title>
        <meta name="description" content="Quiz de animes, filmes, séries, jogos e músicas para jogar em casal ou em grupo." />
      </Head>
      <Title>Quiz de Réveillon</Title>
      <Card>
        <Body center>Todos jogam no mesmo aparelho, cada um na sua vez.</Body>
        <Button variant="primary" label="Duelo do casal" onPress={() => router.push('/casal')} />
        <Button variant="primary" label="Quiz com amigos" onPress={() => router.push('/amigos')} />
      </Card>
    </Screen>
  );
}
