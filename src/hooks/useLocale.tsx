import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Locale, LocaleContextValue } from '@/types/locale';

// guarda só a escolha feita no botão; sem escolha, vale o idioma do aparelho.
// (a chave antiga, 'locale', era gravada sozinha em toda visita, por isso mudou)
const STORAGE_KEY = 'lang-choice';
const LocaleContext = createContext<LocaleContextValue | null>(null);

function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'pt';
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === 'pt' || stored === 'en') return stored;
  const device = navigator.languages?.[0] ?? navigator.language ?? 'pt';
  return device.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(getInitialLocale);

  useEffect(() => {
    document.documentElement.setAttribute('lang', locale === 'pt' ? 'pt-BR' : 'en');
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    setLocaleState(next);
  }, []);
  const toggleLocale = useCallback(
    () => setLocale(locale === 'pt' ? 'en' : 'pt'),
    [locale, setLocale],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, toggleLocale, setLocale }),
    [locale, toggleLocale, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale deve ser usado dentro de <LocaleProvider>');
  return ctx;
}
