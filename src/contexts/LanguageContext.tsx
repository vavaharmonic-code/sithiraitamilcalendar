import React, { createContext, useCallback, useContext, useMemo, useRef } from 'react';
import type { LanguageMode } from '../types/calendar';

export interface LanguageContextValue {
  lang: LanguageMode;
  isEn: boolean;
  setLang: (lang: LanguageMode) => void;
  t: (ta: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'ta',
  isEn: false,
  setLang: () => {},
  t: (ta) => ta,
});

export const LanguageProvider: React.FC<{
  lang: LanguageMode;
  setLang: (lang: LanguageMode) => void;
  children: React.ReactNode;
}> = ({ lang, setLang, children }) => {
  const isEn = lang === 'en';
  const setLangRef = useRef(setLang);
  setLangRef.current = setLang;

  const stableSetLang = useCallback((nextLang: LanguageMode) => {
    setLangRef.current(nextLang);
  }, []);

  const t = useCallback((ta: string, en: string) => (isEn ? en : ta), [isEn]);

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, isEn, setLang: stableSetLang, t }),
    [lang, isEn, stableSetLang, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
