import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/components/ui';
import { handleNavigationKey, useWebKeys } from '@/components/useWebKeys';

export default function RootLayout() {
  useWebKeys(handleNavigationKey);
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.night } }} />
    </>
  );
}
