import { useEffect, useState } from 'react';

/** Evento que o Chrome/Edge/Android disparam quando o site pode ser instalado como app. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// O evento dispara uma vez, logo no carregamento: guarda já no import do módulo.
let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/**
 * canInstall: o navegador oferece instalação (Android/Chrome/Edge).
 * showIosHint: iPhone/iPad no Safari, onde só dá para instalar pelo menu Compartilhar.
 */
export function useInstallPrompt() {
  const [, force] = useState(0);

  useEffect(() => {
    const fn = () => force((n) => n + 1);
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }, []);

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    notify();
  };

  const standalone = typeof window !== 'undefined' && isStandalone();
  return {
    canInstall: !!deferred && !standalone,
    showIosHint: typeof window !== 'undefined' && isIos() && !standalone,
    standalone,
    ios: typeof window !== 'undefined' && isIos(),
    install,
  };
}
