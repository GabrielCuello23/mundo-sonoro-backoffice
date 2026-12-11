import { setRuntimeTranslations } from '@/lib/runtime-translations';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import spanish from '@/i18n/es.json';

export type Language = 'es' | 'en' | 'pt' | 'it' | 'de' | 'fr';
export const languages: Array<{ code: Language; label: string; nativeLabel: string }> = [
  { code: 'es', label: 'Español', nativeLabel: 'ES' },
  { code: 'en', label: 'English', nativeLabel: 'EN' },
  { code: 'pt', label: 'Português', nativeLabel: 'PT' },
  { code: 'it', label: 'Italiano', nativeLabel: 'IT' },
  { code: 'de', label: 'Deutsch', nativeLabel: 'DE' },
  { code: 'fr', label: 'Français', nativeLabel: 'FR' },
];
type Dictionary = Record<string, string>;
const loaders = {
  es: async () => spanish,
  en: async () => (await import('@/i18n/en.json')).default,
  pt: async () => (await import('@/i18n/pt.json')).default,
  it: async () => (await import('@/i18n/it.json')).default,
  de: async () => (await import('@/i18n/de.json')).default,
  fr: async () => (await import('@/i18n/fr.json')).default,
};
type LanguageContextValue = { language: Language; setLanguage: (language: Language) => void; t: (key: string, fallback?: string) => string };
const LanguageContext = createContext<LanguageContextValue | null>(null);
function storedLanguage(): Language {
  const cookie = document.cookie.split('; ').find((item) => item.startsWith('mundo-sonoro-language='))?.split('=')[1];
  return languages.some((item) => item.code === cookie) ? cookie as Language : 'es';
}
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ language: Language; dictionary: Dictionary }>({ language: 'es', dictionary: spanish });
  const version = useRef(0);
  const setLanguage = useCallback((language: Language) => {
    const requested = ++version.current;
    void loaders[language]().then((dictionary) => {
      if (requested !== version.current) return;
      setRuntimeTranslations(dictionary);
      setState({ language, dictionary });
      document.cookie = `mundo-sonoro-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
      document.documentElement.lang = language;
      try { localStorage.setItem('mundo-sonoro-language', language); } catch { /* Cookie remains the source of truth. */ }
    }).catch(() => { /* Keep the loaded language if its replacement cannot be fetched. */ });
  }, []);
  useEffect(() => { setLanguage(storedLanguage()); }, [setLanguage]);
  const value = useMemo(() => ({ language: state.language, setLanguage,
    t: (key: string, fallback?: string) => state.dictionary[key] ?? (spanish as Dictionary)[key] ?? fallback ?? key,
  }), [state, setLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
export function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <label className="inline-flex items-center">
      <span className="sr-only">{t("language")}</span>
      <select
        aria-label={t("language")}
        value={language}
        onChange={(event) => setLanguage(event.target.value as Language)}
        className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        {languages.map((item) => (
          <option key={item.code} value={item.code}>
            {item.nativeLabel} · {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
