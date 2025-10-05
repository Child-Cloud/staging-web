import { parseJsonSafe } from "@/lib/http";
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { resolveLanguage } from '@/i18n';

interface User {
  id: string;
  schoolId: string;
  preferredLocale?: string | null;
  schoolDefaultLocale?: string | null;
}

interface LanguageContextType {
  currentLanguage: string;
  isLanguageLoaded: boolean;
  changeLanguage: (language: string) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: React.ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const { i18n } = useTranslation();
  const [isLanguageLoaded, setIsLanguageLoaded] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState('en-ZA');

  // Fetch user info to get language preferences
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/me'],
    retry: false
  });

  // Initialize language when user data is available
  useEffect(() => {
    if (user && !isLanguageLoaded) {
      const resolvedLanguage = resolveLanguage(user.preferredLocale, user.schoolDefaultLocale);
      
      if (resolvedLanguage !== i18n.language) {
        i18n.changeLanguage(resolvedLanguage).then(() => {
          setCurrentLanguage(resolvedLanguage);
          setIsLanguageLoaded(true);
        });
      } else {
        setCurrentLanguage(resolvedLanguage);
        setIsLanguageLoaded(true);
      }
    } else if (!user && !isLanguageLoaded) {
      // No user data available, use default language
      const fallbackLanguage = 'en-ZA';
      if (fallbackLanguage !== i18n.language) {
        i18n.changeLanguage(fallbackLanguage).then(() => {
          setCurrentLanguage(fallbackLanguage);
          setIsLanguageLoaded(true);
        });
      } else {
        setCurrentLanguage(fallbackLanguage);
        setIsLanguageLoaded(true);
      }
    }
  }, [user, i18n, isLanguageLoaded]);

  const changeLanguage = async (language: string) => {
    await i18n.changeLanguage(language);
    setCurrentLanguage(language);
  };

  const value: LanguageContextType = {
    currentLanguage,
    isLanguageLoaded,
    changeLanguage
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}