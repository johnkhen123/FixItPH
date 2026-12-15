import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LANGUAGE, LANGUAGES, translations } from './translations';

const LanguageContext = createContext(null);
export const LANGUAGE_KEY = 'fixitph_lang';
const EVENT = 'fixitph:lang';

function readLang() {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    return LANGUAGES.some((l) => l.code === saved) ? saved : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

/** Fills {placeholders} in a translated string. */
function interpolate(text, vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, key) => (vars[key] == null ? match : String(vars[key])));
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readLang);

  useEffect(() => {
    const sync = () => setLangState(readLang());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'tl' ? 'tl' : 'en';
  }, [lang]);

  const setLang = useCallback((next) => {
    const value = LANGUAGES.some((l) => l.code === next) ? next : DEFAULT_LANGUAGE;
    try {
      localStorage.setItem(LANGUAGE_KEY, value);
    } catch {
      /* private mode: keep the choice for this session only */
    }
    window.dispatchEvent(new Event(EVENT));
    setLangState(value);
  }, []);

  const t = useCallback(
    (key, vars) => {
      const text = translations[lang]?.[key] ?? translations[DEFAULT_LANGUAGE]?.[key] ?? key;
      return interpolate(text, vars);
    },
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t, isTagalog: lang === 'tl' }), [lang, setLang, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useI18n must be used inside <LanguageProvider>');
  return ctx;
}
