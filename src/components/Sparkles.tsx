import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

const COUNT = 22;

// Posições e ritmos fixos: o fundo não muda de cara a cada renderização.
const SPARKLES = Array.from({ length: COUNT }, (_, index) => ({
  left: (index * 61) % 100,
  size: 10 + ((index * 7) % 14),
  duration: 9000 + ((index * 1733) % 11000),
  start: ((index * 37) % 100) / 100,
}));

/** Brilhos dourados caindo atrás da janela. Não aparecem para quem pede menos movimento. */
export function Sparkles() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (active) setVisible(!reduce);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!visible) return null;
  return (
    <View
      style={styles.layer}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {SPARKLES.map((sparkle, index) => (
        <Sparkle key={index} {...sparkle} />
      ))}
    </View>
  );
}

function Sparkle({ left, size, duration, start }: (typeof SPARKLES)[number]) {
  const { height } = useWindowDimensions();
  const [progress] = useState(() => new Animated.Value(start));

  useEffect(() => {
    const fall = (toValue: number, time: number) =>
      Animated.timing(progress, { toValue, duration: time, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
    // A primeira queda parte de onde o brilho já está; depois ele recomeça do topo.
    const loop = Animated.loop(fall(1, duration));
    const first = fall(1, duration * (1 - start));
    first.start(({ finished }) => {
      if (!finished) return;
      progress.setValue(0);
      loop.start();
    });
    return () => {
      first.stop();
      loop.stop();
    };
  }, [progress, duration, start]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [-size * 2, height + size] });
  return (
    <Animated.Text style={[styles.sparkle, { left: `${left}%`, fontSize: size, transform: [{ translateY }] }]}>
      ✦
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden', pointerEvents: 'none' },
  sparkle: { position: 'absolute', top: 0, color: '#f2c14e', opacity: 0.5 },
});
