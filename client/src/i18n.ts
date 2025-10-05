import { parseJsonSafe } from "@/lib/http";
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import HttpBackend from 'i18next-http-backend';

const supportedLanguages = ["en", "af-ZA"];

const rtlLanguages = ['ar', 'he'];

i18n
  .use(HttpBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: "en",
    supportedLngs: ["en", "af-ZA"],
    load: "currentOnly",
    nonExplicitSupportedLngs: false,
    detection: { order: ["localStorage","cookie","querystring","navigator"] },
    backend: { loadPath: "/locales/{{lng}}/{{ns}}.json" },
    ns: ["common","nav","toasts","settings"],
    defaultNS: "common",
  });

// Handle RTL languages
i18n.on('languageChanged', (lng) => {
  const isRTL = rtlLanguages.includes(lng);
  document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  document.documentElement.lang = lng;
  
  // Store the selected language in localStorage
  localStorage.setItem('childcloud-language', lng);
});

export default i18n;

// Helper function to get supported languages with their display names
export const getSupportedLanguages = () => [
  { code: 'en-ZA', name: 'English (South Africa)', nativeName: 'English (South Africa)' },
  { code: 'af-ZA', name: 'Afrikaans (South Africa)', nativeName: 'Afrikaans (Suid-Afrika)' },
  { code: 'zu-ZA', name: 'Zulu (South Africa)', nativeName: 'isiZulu (iNingizimu Afrika)' },
  { code: 'xh-ZA', name: 'Xhosa (South Africa)', nativeName: 'isiXhosa (uMzantsi Afrika)' },
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)', nativeName: 'Português (Brasil)' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands' },
  { code: 'zh-Hans', name: 'Chinese (Simplified)', nativeName: '简体中文' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית' }
];

// Helper function to resolve language precedence
export const resolveLanguage = (userPreferred?: string | null, schoolDefault?: string | null): string => {
  // Precedence: user preference > school default > browser > fallback
  if (userPreferred && supportedLanguages.includes(userPreferred)) {
    return userPreferred;
  }
  
  if (schoolDefault && supportedLanguages.includes(schoolDefault)) {
    return schoolDefault;
  }
  
  // Check browser language
  const browserLang = navigator.language || navigator.languages?.[0];
  if (browserLang && supportedLanguages.includes(browserLang)) {
    return browserLang;
  }
  
  // Check for partial matches (e.g., 'en' for 'en-US')
  if (browserLang) {
    const langCode = browserLang.split('-')[0];
    const match = supportedLanguages.find(lang => lang.startsWith(langCode));
    if (match) return match;
  }
  
  return 'en-ZA'; // Fallback
};