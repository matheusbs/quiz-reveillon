import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, useWindowDimensions, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Sparkles } from './Sparkles';

export const colors = {
  night: '#0f1d2e',
  card: '#f8f1e3',
  ink: '#23202b',
  gold: '#f2c14e',
  ruby: '#b8323f',
  pine: '#1f6b4c',
  snow: '#eef4fb',
  sand: '#e6dcc6',
  blush: '#f3d3d3',
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Escala textos e espaçamentos pelo tamanho da tela, do celular à TV. */
export function useScale() {
  const { width, height } = useWindowDimensions();
  const isWide = width > height;
  const factor = clamp(isWide ? Math.min(width / 900, height / 560) : Math.min(width / 390, height / 780), 0.8, 4);
  return { isWide, size: (value: number) => Math.round(value * factor) };
}

/** Janela centralizada sobre o fundo animado; só rola quando o conteúdo realmente não cabe. */
export function Screen({ children, maxWidth = 640 }: { children: ReactNode; maxWidth?: number }) {
  const { size } = useScale();
  return (
    <SafeAreaView style={styles.screen}>
      <Sparkles />
      <ScrollView contentContainerStyle={[styles.scroll, { padding: size(10) }]} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', maxWidth: size(maxWidth), gap: size(10) }}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { size } = useScale();
  return <View style={[styles.card, { padding: size(12), gap: size(8), borderRadius: size(16) }, style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  const { size } = useScale();
  return (
    <Text accessibilityRole="header" style={[styles.title, { fontSize: size(32) }]}>
      {children}
    </Text>
  );
}

type BodyProps = { children: ReactNode; bold?: boolean; light?: boolean; center?: boolean; singleLine?: boolean };

export function Body({ children, bold, light, center, singleLine }: BodyProps) {
  const { size } = useScale();
  return (
    <Text
      numberOfLines={singleLine ? 1 : undefined}
      style={{
        fontSize: size(15),
        lineHeight: size(21),
        fontWeight: bold ? '800' : '400',
        color: light ? colors.snow : colors.ink,
        textAlign: center ? 'center' : 'left',
      }}>
      {children}
    </Text>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'plain' | 'chip' | 'option';
  tone?: 'correct' | 'wrong';
  selected?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'chip', tone, selected, disabled, accessibilityLabel, style }: ButtonProps) {
  const { size } = useScale();
  const [focused, setFocused] = useState(false);
  const highlighted = variant === 'primary' || selected || tone === 'correct';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.button,
        { paddingVertical: size(variant === 'chip' ? 7 : 11), paddingHorizontal: size(12), borderRadius: size(10) },
        variant === 'option' && styles.option,
        variant === 'primary' && { backgroundColor: colors.ruby },
        selected && { backgroundColor: colors.pine },
        tone === 'correct' && { backgroundColor: colors.pine },
        tone === 'wrong' && { backgroundColor: colors.blush },
        focused && styles.focused,
        (pressed || (disabled && !tone && variant === 'primary')) && { opacity: 0.6 },
        style,
      ]}>
      <Text
        style={{
          fontSize: size(variant === 'chip' ? 14 : 16),
          fontWeight: '700',
          textAlign: variant === 'option' ? 'left' : 'center',
          textDecorationLine: tone === 'wrong' ? 'line-through' : 'none',
          color: highlighted ? '#fff' : colors.ink,
        }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps) {
  const { size } = useScale();
  return (
    <TextInput
      placeholderTextColor="#6f6a63"
      {...props}
      style={[styles.field, { fontSize: size(16), padding: size(9), borderRadius: size(10) }]}
    />
  );
}

export function Row({ children }: { children: ReactNode }) {
  const { size } = useScale();
  return <View style={[styles.row, { gap: size(8) }]}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: colors.card, borderTopWidth: 6, borderTopColor: colors.ruby },
  title: { color: colors.gold, fontWeight: '800', textAlign: 'center' },
  button: { backgroundColor: colors.sand, borderWidth: 2, borderColor: 'transparent', justifyContent: 'center' },
  option: { backgroundColor: '#fff', borderColor: '#d8ccb2' },
  focused: { borderColor: colors.gold },
  field: { flex: 1, minWidth: 120, backgroundColor: '#fff', borderWidth: 2, borderColor: '#cbbfa6', color: colors.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
