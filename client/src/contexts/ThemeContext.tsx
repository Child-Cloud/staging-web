import { parseJsonSafe } from "@/lib/http";
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type ColorTheme = 'blue' | 'purple' | 'green' | 'orange' | 'red' | 'pink' | 'indigo' | 'teal';
export type AccentColor = 'blue' | 'purple' | 'green' | 'orange' | 'red' | 'pink' | 'indigo' | 'teal' | 'yellow' | 'emerald';

export interface ThemeSettings {
  colorTheme: ColorTheme;
  accentColor: AccentColor;
  darkMode: boolean;
}

interface ThemeContextType {
  settings: ThemeSettings;
  updateTheme: (theme: ColorTheme) => void;
  updateAccent: (accent: AccentColor) => void;
  toggleDarkMode: () => void;
  resetToDefault: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const defaultTheme: ThemeSettings = {
  colorTheme: 'blue',
  accentColor: 'blue',
  darkMode: false,
};

const themeClasses = {
  blue: {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'bg-blue-100 text-blue-700 hover:bg-blue-200',
    accent: 'text-blue-600 border-blue-600 hover:bg-blue-50',
    sidebar: 'bg-blue-900 text-blue-100',
    gradient: 'from-blue-600 to-blue-800',
  },
  purple: {
    primary: 'bg-purple-600 hover:bg-purple-700 text-white',
    secondary: 'bg-purple-100 text-purple-700 hover:bg-purple-200',
    accent: 'text-purple-600 border-purple-600 hover:bg-purple-50',
    sidebar: 'bg-purple-900 text-purple-100',
    gradient: 'from-purple-600 to-purple-800',
  },
  green: {
    primary: 'bg-green-600 hover:bg-green-700 text-white',
    secondary: 'bg-green-100 text-green-700 hover:bg-green-200',
    accent: 'text-green-600 border-green-600 hover:bg-green-50',
    sidebar: 'bg-green-900 text-green-100',
    gradient: 'from-green-600 to-green-800',
  },
  orange: {
    primary: 'bg-orange-600 hover:bg-orange-700 text-white',
    secondary: 'bg-orange-100 text-orange-700 hover:bg-orange-200',
    accent: 'text-orange-600 border-orange-600 hover:bg-orange-50',
    sidebar: 'bg-orange-900 text-orange-100',
    gradient: 'from-orange-600 to-orange-800',
  },
  red: {
    primary: 'bg-red-600 hover:bg-red-700 text-white',
    secondary: 'bg-red-100 text-red-700 hover:bg-red-200',
    accent: 'text-red-600 border-red-600 hover:bg-red-50',
    sidebar: 'bg-red-900 text-red-100',
    gradient: 'from-red-600 to-red-800',
  },
  pink: {
    primary: 'bg-pink-600 hover:bg-pink-700 text-white',
    secondary: 'bg-pink-100 text-pink-700 hover:bg-pink-200',
    accent: 'text-pink-600 border-pink-600 hover:bg-pink-50',
    sidebar: 'bg-pink-900 text-pink-100',
    gradient: 'from-pink-600 to-pink-800',
  },
  indigo: {
    primary: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    secondary: 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200',
    accent: 'text-indigo-600 border-indigo-600 hover:bg-indigo-50',
    sidebar: 'bg-indigo-900 text-indigo-100',
    gradient: 'from-indigo-600 to-indigo-800',
  },
  teal: {
    primary: 'bg-teal-600 hover:bg-teal-700 text-white',
    secondary: 'bg-teal-100 text-teal-700 hover:bg-teal-200',
    accent: 'text-teal-600 border-teal-600 hover:bg-teal-50',
    sidebar: 'bg-teal-900 text-teal-100',
    gradient: 'from-teal-600 to-teal-800',
  },
  yellow: {
    primary: 'bg-yellow-600 hover:bg-yellow-700 text-white',
    secondary: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200',
    accent: 'text-yellow-600 border-yellow-600 hover:bg-yellow-50',
    sidebar: 'bg-yellow-900 text-yellow-100',
    gradient: 'from-yellow-600 to-yellow-800',
  },
  emerald: {
    primary: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    secondary: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200',
    accent: 'text-emerald-600 border-emerald-600 hover:bg-emerald-50',
    sidebar: 'bg-emerald-900 text-emerald-100',
    gradient: 'from-emerald-600 to-emerald-800',
  },
};

export const getThemeClasses = (theme: ColorTheme | AccentColor) => themeClasses[theme as keyof typeof themeClasses];

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ThemeSettings>(defaultTheme);

  useEffect(() => {
    // Load saved theme from localStorage
    const savedTheme = localStorage.getItem('childcloud-theme');
    console.log('Loading saved theme:', savedTheme);
    if (savedTheme) {
      try {
        const parsed = JSON.parse(savedTheme);
        console.log('Parsed theme settings:', parsed);
        setSettings({ ...defaultTheme, ...parsed });
      } catch (error) {
        console.error('Error loading theme settings:', error);
      }
    }
  }, []);

  useEffect(() => {
    console.log('Theme settings changed:', settings);
    
    // Apply dark mode class to document
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Apply custom CSS properties for dynamic theming
    const root = document.documentElement;
    const themeColors = themeClasses[settings.colorTheme];
    const accentColors = themeClasses[settings.accentColor];

    // Save to localStorage
    localStorage.setItem('childcloud-theme', JSON.stringify(settings));
    console.log('Saved theme to localStorage:', JSON.stringify(settings));
  }, [settings]);

  const updateTheme = (theme: ColorTheme) => {
    console.log('Updating theme to:', theme);
    setSettings(prev => ({ ...prev, colorTheme: theme }));
  };

  const updateAccent = (accent: AccentColor) => {
    console.log('Updating accent to:', accent);
    setSettings(prev => ({ ...prev, accentColor: accent }));
  };

  const toggleDarkMode = () => {
    console.log('Toggling dark mode');
    setSettings(prev => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const resetToDefault = () => {
    setSettings(defaultTheme);
  };

  const value: ThemeContextType = {
    settings,
    updateTheme,
    updateAccent,
    toggleDarkMode,
    resetToDefault,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// Utility function to get theme-aware classes
export function getThemedClass(
  baseClass: string,
  themeType: 'primary' | 'secondary' | 'accent' | 'sidebar' | 'gradient',
  theme?: ColorTheme
) {
  const currentTheme = theme || 'blue';
  const themeColors = themeClasses[currentTheme as keyof typeof themeClasses];
  return `${baseClass} ${themeColors[themeType]}`;
}