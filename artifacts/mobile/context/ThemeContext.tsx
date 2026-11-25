import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Theme = 'light' | 'dark';
const KEY = 'elan.theme.v1';
const ThemeContext = createContext({
  theme: 'light' as Theme,
  ready: false,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');
  const [ready, setReady] = useState(false);
  const saves = useRef(Promise.resolve());

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (mounted && (saved === 'light' || saved === 'dark')) setTheme(saved);
      })
      .catch(() => {
        if (mounted) Alert.alert('Theme could not be loaded', 'You can still choose a theme using the sun or moon.');
      })
      .finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);

  const toggleTheme = () => {
    if (!ready) return;
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    // Queue writes so rapid taps cannot leave an older preference saved.
    saves.current = saves.current
      .then(() => AsyncStorage.setItem(KEY, next))
      .catch(() => Alert.alert('Theme could not be saved', 'Your theme changed for now. Please try again to remember it next time.'));
  };

  return <ThemeContext.Provider value={{ theme, ready, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
