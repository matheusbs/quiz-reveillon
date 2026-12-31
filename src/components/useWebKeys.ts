import { useEffect } from 'react';
import { Platform } from 'react-native';

/** Atalhos para teclado e controle remoto na versão web; no celular não faz nada. */
export function useWebKeys(onKey: (key: string) => void) {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const listener = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement | null)?.tagName === 'INPUT';
      if (!typing && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) onKey(event.key);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [onKey]);
}

/** Setas movem o foco entre botões; "F" alterna a tela cheia. */
export function handleNavigationKey(key: string) {
  if (key === 'f' || key === 'F') {
    const toggle = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    toggle?.catch(() => {});
    return;
  }
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[key];
  if (!step) return;
  // Ignora botões desativados e os de telas que ficaram escondidas na pilha.
  const selector = 'button:not(:disabled), [role="button"]:not([aria-disabled="true"]), input';
  const targets = [...document.querySelectorAll<HTMLElement>(selector)].filter((element) => element.getClientRects().length > 0);
  if (targets.length === 0) return;
  const next = targets.indexOf(document.activeElement as HTMLElement) + step;
  targets[(next + targets.length) % targets.length].focus();
}
