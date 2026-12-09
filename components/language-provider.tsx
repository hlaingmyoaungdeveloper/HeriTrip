"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { english, translate, type Language, type TranslationKey } from "@/lib/i18n";

const STORAGE_KEY = "heritrip-language";
const COOKIE_NAME = "heritrip-language";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLanguage,
  children,
}: {
  initialLanguage: Language;
  children: React.ReactNode;
}) {
  const [language, setLanguage] = useState<Language>(initialLanguage);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "my") setLanguage(stored);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, language);
    document.cookie = `${COOKIE_NAME}=${language}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = language === "my" ? "my" : "en";
  }, [language]);

  const value = useMemo(
    () => ({ language, setLanguage, t: (key: TranslationKey) => translate(language, key) }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider.");
  return context;
}

export function Text({ id }: { id: TranslationKey }) {
  const { t } = useLanguage();
  return <>{t(id) ?? english[id]}</>;
}

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div className={`language-switcher${compact ? " is-compact" : ""}`} role="group" aria-label={t("language.label")}>
      <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>EN</button>
      <span aria-hidden="true">|</span>
      <button type="button" aria-pressed={language === "my"} onClick={() => setLanguage("my")}>မြန်မာ</button>
    </div>
  );
}
