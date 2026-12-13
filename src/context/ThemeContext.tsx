import React, { createContext, useContext, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';

type Theme = 'dark' | 'light';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  reduceEffects: boolean;
  setReduceEffects: (reduce: boolean) => void;
  toggleReduceEffects: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('studyos_theme') as Theme;
    return saved || 'dark';
  });

  const [reduceEffects, setReduceEffectsState] = useState<boolean>(() => {
    return localStorage.getItem('studyos_reduce_effects') === 'true';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    localStorage.setItem('studyos_theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (reduceEffects) {
      root.classList.add('reduce-effects');
    } else {
      root.classList.remove('reduce-effects');
    }
    localStorage.setItem('studyos_reduce_effects', String(reduceEffects));
  }, [reduceEffects]);

  const toggleTheme = () => {
    setThemeState(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTheme = (t: Theme) => {
    setThemeState(t);
  };

  const setReduceEffects = (reduce: boolean) => {
    setReduceEffectsState(reduce);
  };

  const toggleReduceEffects = () => {
    setReduceEffectsState(prev => !prev);
  };

  return (
    <ThemeContext.Provider
      value={{ theme, toggleTheme, setTheme, reduceEffects, setReduceEffects, toggleReduceEffects }}
    >
      <MotionConfig reducedMotion={reduceEffects ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};
