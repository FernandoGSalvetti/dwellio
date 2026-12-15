import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ptBR from './locales/pt-BR.json';

export type SupportedLocale = 'pt-BR' | 'en';

export const resources = {
  'pt-BR': { translation: ptBR },
  en: { translation: en },
} as const;

export const resolveLocale = (languageTag?: string | null): SupportedLocale => {
  if (typeof languageTag === 'string' && languageTag.toLowerCase().startsWith('pt')) {
    return 'pt-BR';
  }
  return 'en';
};

export const initI18n = (languageTag?: string | null): typeof i18n => {
  const lng = resolveLocale(languageTag);
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources,
      lng,
      fallbackLng: 'en',
      interpolation: { escapeValue: false },
    });
  } else if (i18n.language !== lng) {
    void i18n.changeLanguage(lng);
  }
  return i18n;
};

export default i18n;
