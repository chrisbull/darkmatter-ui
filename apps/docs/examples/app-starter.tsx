'use client';
import { Settings } from 'lucide-react';
import { useState } from 'react';
import {
  AppShell,
  AppSidebar,
  SidebarGroup,
  SidebarItem,
  AppHeader,
  Container,
  ThemeProvider,
  PageTitle,
  SectionCard,
  ListRow,
  ThemeSwitch,
  ThemeToggle,
  SidebarFooter,
} from '@darkmatter-ui/react';
export default function Example() {
  const [screen, go] = useState('Overview');
  const sidebar = (
    <AppSidebar
      storageKey="example:starter"
      footer={
        <SidebarFooter>
          <SidebarItem
            icon={<Settings />}
            aria-current={screen === 'Settings' ? 'page' : undefined}
            onClick={() => go('Settings')}
          >
            Settings
          </SidebarItem>
          <ThemeToggle />
        </SidebarFooter>
      }
    >
      <SidebarGroup label="Atlas">
        {['Overview', 'Collection'].map((name) => (
          <SidebarItem
            key={name}
            aria-current={name === screen ? 'page' : undefined}
            onClick={() => go(name)}
          >
            {name}
          </SidebarItem>
        ))}
      </SidebarGroup>
    </AppSidebar>
  );
  return (
    <ThemeProvider>
      <AppShell sidebar={sidebar} header={<AppHeader title="Atlas" />}>
        <Container>
          <PageTitle>{screen}</PageTitle>
          {screen === 'Settings' ? (
            <ThemeSwitch />
          ) : (
            <SectionCard title="Maps">
              <ListRow title="River bend" meta="Field notes" />
            </SectionCard>
          )}
        </Container>
      </AppShell>
    </ThemeProvider>
  );
}
