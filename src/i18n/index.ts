import { createInstance } from 'i18next';
import 'intl-pluralrules';
import { getLocales } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import { initReactI18next, useTranslation } from 'react-i18next';
import labels from './console-labels.json';
import { en, id, type StringKey } from './strings';

export type Lang = 'en' | 'id';

const LANG_KEY = 'voltrus.lang';

function phoneLang(): Lang {
  return getLocales()[0]?.languageCode === 'en' ? 'en' : 'id';
}

function storedLang(): Lang | null {
  const value = SecureStore.getItem(LANG_KEY);
  return value === 'en' || value === 'id' ? value : null;
}

const i18n = createInstance();
void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: { ...labels.en, ...en } },
    id: { translation: { ...labels.id, ...en, ...id } },
  },
  lng: storedLang() ?? phoneLang(),
  fallbackLng: 'en',
  // Console keys are dotted paths ("col.unitPrice"), not nested objects.
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  returnNull: false,
});

export function setLang(lang: Lang): void {
  SecureStore.setItem(LANG_KEY, lang);
  void i18n.changeLanguage(lang);
}

export function currentLang(): Lang {
  return i18n.language === 'en' ? 'en' : 'id';
}

/** t() for the app's own keys, plus label lookups that fall back to null when the console has no label. */
export function useT() {
  const { t, i18n: instance } = useTranslation();
  const lang: Lang = instance.language === 'en' ? 'en' : 'id';
  const tt = (key: StringKey, vars?: Record<string, string | number>) => t(key, vars ?? {});
  const label = (key: string): string | null => (instance.exists(key) ? t(key) : null);
  return { t: tt, label, lang };
}

export default i18n;
