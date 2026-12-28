import './globals.css';
import '@darkmatter-ui/react/styles.css';
import type { ReactNode } from 'react';
export const metadata = { title: 'Workspace consumer' };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
