import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PartyScreen from '@/app/amigos';
import CoupleScreen from '@/app/casal';
import { categories } from '@/game/bank';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const show = (element: React.ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>);
const press = async (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

/** Descobre, pelas alternativas na tela, qual é a resposta certa. */
function correctOption() {
  const all = categories.flatMap((category) => category.questions);
  const question = all.find(
    (item) => screen.queryByText(item.prompt) && [item.correct, ...item.wrong].every((o) => screen.queryByRole('button', { name: o })),
  );
  return question!.correct;
}

beforeEach(() => AsyncStorage.clear());

it('joga um duelo completo com nomes em branco até o resultado', async () => {
  await show(<CoupleScreen />);
  await press('Rápida (12)');
  await press(/Começar o duelo/);
  expect(await screen.findByText('Vez de Jogador 1')).toBeTruthy();

  for (let turn = 0; turn < 12; turn++) {
    if (screen.queryByText(/Carta do coração/)) {
      await press('Errou feio');
      await press('Errou feio');
    }
    await press(correctOption());
    await press(turn === 11 ? 'Ver resultado' : 'Próxima');
  }
  expect(screen.getByText(/venceu|Empate/)).toBeTruthy();
});

it('adiciona e remove pessoas na versão para amigos', async () => {
  await show(<PartyScreen />);
  await screen.findByLabelText('Nome da pessoa 2');
  expect(screen.queryByRole('button', { name: 'Remover pessoa 1' })).toBeNull();
  await press('+ Adicionar pessoa');
  expect(screen.getByLabelText('Nome da pessoa 3')).toBeTruthy();
  await press('Remover pessoa 3');
  expect(screen.queryByLabelText('Nome da pessoa 3')).toBeNull();
});

it('não deixa começar sem categorias', async () => {
  await show(<PartyScreen />);
  await screen.findByLabelText('Nome da pessoa 1');
  await press('Desmarcar tudo');
  expect(screen.getByText('Escolha mais categorias para começar.')).toBeTruthy();
  expect(screen.getByRole('button', { name: /Começar/ })).toBeDisabled();
});

it('começa a partida do grupo com o nome digitado', async () => {
  await show(<PartyScreen />);
  await fireEvent.changeText(await screen.findByLabelText('Nome da pessoa 1'), '  Lia  ');
  await press(/Começar/);
  expect(await screen.findByText('Vez de Lia')).toBeTruthy();
});
