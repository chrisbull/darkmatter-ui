import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { AppShell, StatusBar, StatusChip } from '@darkmatter-ui/react';
import '@darkmatter-ui/react/styles.css';
import { Appearance, Navigation, PageBar } from './navigation';

export default async function Layout({ children }: { children: ReactNode }) {
  const prefs = await cookies();
  const choice = prefs.get('dm-theme')?.value;
  const theme = choice === 'light' || choice === 'dark' ? choice : 'system';
  const saved = prefs.get('dm-sidebar')?.value;
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <Appearance initial={theme}>
          <AppShell
            sidebar={<Navigation saved={saved} />}
            header={<PageBar />}
            status={
              <StatusBar>
                <StatusChip tone="success">Online</StatusChip>
              </StatusBar>
            }
          >
            {children}
          </AppShell>
        </Appearance>
      </body>
    </html>
  );
}
