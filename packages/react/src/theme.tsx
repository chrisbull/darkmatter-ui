'use client';

import { createContext, useContext, useState, type ComponentProps, type CSSProperties } from 'react';
import { part } from './parts.js';

export type Theme = 'light' | 'dark' | 'system';
export type ThemeProviderProps = ComponentProps<'div'> & {
  theme?: Theme;
  style?: CSSProperties & { [token: `--dm-${string}`]: string | number };
};

// undefined: standalone, use Radix's body portal. null: wait for this scope's
// container so an initially open overlay never mounts with the wrong theme.
const PortalHost = createContext<HTMLDivElement | null | undefined>(undefined);
export function usePortalHost() {
  return useContext(PortalHost);
}

export function ThemeProvider({ theme = 'system', children, className, ...props }: ThemeProviderProps) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  return (
    <div {...props} className={part('theme', className)} data-dm-theme={theme}>
      <PortalHost.Provider value={host}>{children}</PortalHost.Provider>
      <div data-dm-portals="" ref={setHost} />
    </div>
  );
}
