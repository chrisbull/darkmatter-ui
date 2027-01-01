'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ComponentProps,
  type CSSProperties,
} from 'react';
import { part } from './parts.js';

export type Theme = 'light' | 'dark' | 'system';
export type ThemeProviderProps = ComponentProps<'div'> & {
  theme?: Theme;
  defaultTheme?: Theme;
  storageKey?: string;
  onThemeChange?: (theme: Theme) => void;
  style?: CSSProperties & { [token: `--dm-${string}`]: string | number };
};

// undefined: standalone, use Radix's body portal. null: wait for this scope's
// container so an initially open overlay never mounts with the wrong theme.
const PortalHost = createContext<HTMLDivElement | null | undefined>(undefined);
export function usePortalHost() {
  return useContext(PortalHost);
}

const Appearance = createContext<{ theme: Theme; change: (theme: Theme) => void } | null>(null);
export function useAppearance() {
  return useContext(Appearance);
}

export function ThemeProvider({
  theme: controlled,
  defaultTheme,
  storageKey,
  onThemeChange,
  children,
  className,
  ...props
}: ThemeProviderProps) {
  const [local, setLocal] = useState<Theme>(defaultTheme ?? 'system');
  const theme = controlled ?? local;
  useEffect(() => {
    if (!storageKey || controlled !== undefined) return;
    function sync() {
      try {
        const saved = localStorage.getItem(storageKey!);
        setLocal(saved === 'dark' || saved === 'light' ? saved : 'system');
      } catch {
        /* Storage is optional. */
      }
    }
    if (!defaultTheme) sync();
    const listen = (e: StorageEvent) => {
      if (e.key === storageKey || !e.key) sync();
    };
    window.addEventListener('storage', listen);
    return () => window.removeEventListener('storage', listen);
  }, [storageKey, controlled, defaultTheme]);
  function change(value: Theme) {
    setLocal(value);
    try {
      if (storageKey) localStorage.setItem(storageKey, value);
    } catch {
      /* Session only. */
    }
    onThemeChange?.(value);
  }
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  return (
    <div {...props} className={part('theme', className)} data-dm-theme={theme}>
      <Appearance.Provider value={{ theme, change }}>
        <PortalHost.Provider value={host}>{children}</PortalHost.Provider>
      </Appearance.Provider>
      <div data-dm-portals="" ref={setHost} />
    </div>
  );
}
