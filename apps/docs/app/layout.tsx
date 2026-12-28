import '@darkmatter-ui/react/styles.css';
import './site.css';
import manifest from '../../../app.json';
import type { ReactNode } from 'react';
export const metadata = { title: manifest.name };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
