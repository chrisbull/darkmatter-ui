'use client';
import { useState, useEffect } from 'react';
import { type Theme } from '@darkmatter-ui/react';

export function useAppearance() {
  const [theme, setTheme] = useState<Theme>('system');
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === 'docs:theme')
        setTheme(event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : 'system');
    }
    window.addEventListener('storage', sync);
    try {
      const value = localStorage.getItem('docs:theme');
      if (value === 'light' || value === 'dark') setTheme(value);
    } catch {
      /* Optional preference. */
    }
    return () => window.removeEventListener('storage', sync);
  }, []);
  function onThemeChange(value: Theme) {
    setTheme(value);
    try {
      localStorage.setItem('docs:theme', value);
    } catch {
      /* Keep the session value. */
    }
  }
  return { theme, onThemeChange };
}
