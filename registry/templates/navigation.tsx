'use client';
import { type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, List, Settings } from 'lucide-react';
import {
  NavSearch,
  AppHeader,
  AppSidebar,
  AppSwitcher,
  DropdownMenu,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  ThemeProvider,
  ThemeToggle,
  type Theme,
  type SidebarPreferences,
} from '@darkmatter-ui/react';

const name = 'Atlas';
const links = [
  { href: '/', label: 'Overview', icon: Home },
  { href: '/list', label: 'Collection', icon: List },
];
const settings = { href: '/settings', label: 'Settings', icon: Settings };
const destinations = [...links, settings];

export function matchDestination<T extends { href: string }>(path: string, items: readonly T[]) {
  let parent: T | undefined;
  for (const item of items) {
    const { href } = item;
    if (href === path) return item;
    if (href !== '/' && path.startsWith(href + '/') && (!parent || href.length > parent.href.length)) {
      parent = item;
    }
  }
  return parent;
}

function save(key: string, value: string) {
  document.cookie = key + '=' + encodeURIComponent(value) + '; path=/; max-age=31536000; SameSite=Lax';
}

export function Appearance({ initial, children }: { initial: Theme; children: ReactNode }) {
  return (
    <ThemeProvider
      defaultTheme={initial}
      storageKey="dm:theme"
      onThemeChange={(theme) => save('dm-theme', theme)}
    >
      {children}
    </ThemeProvider>
  );
}

export function Navigation({ saved }: { saved?: string }) {
  const path = usePathname();
  const active = matchDestination(path, destinations);
  const router = useRouter();
  let initial: SidebarPreferences | null = null;
  try {
    if (saved) initial = JSON.parse(saved);
  } catch {
    /* Invalid cookie. */
  }
  return (
    <AppSidebar
      initial={initial}
      onPreferencesChange={(prefs) => save('dm-sidebar', JSON.stringify(prefs))}
      header={
        <SidebarHeader>
          <AppSwitcher
            name={name}
            search={
              <NavSearch
                items={destinations.map(({ href, label }) => ({ id: href, label, run: () => router.push(href) }))}
              />
            }
          >
            {links.map((link) => (
              <DropdownMenu.Item key={link.href} asChild>
                <Link href={link.href}>{link.label}</Link>
              </DropdownMenu.Item>
            ))}
          </AppSwitcher>
        </SidebarHeader>
      }
      footer={
        <SidebarFooter>
          <SidebarItem icon={<Settings aria-hidden />} asChild>
            <Link href={settings.href} aria-current={active === settings ? 'page' : undefined}>
              {settings.label}
            </Link>
          </SidebarItem>
          <ThemeToggle />
        </SidebarFooter>
      }
    >
      <SidebarGroup label="Workspace">
        {links.map(({ href, label, icon: Icon }) => (
          <SidebarItem key={href} icon={<Icon aria-hidden />} asChild>
            <Link href={href} aria-current={active?.href === href ? 'page' : undefined}>
              {label}
            </Link>
          </SidebarItem>
        ))}
      </SidebarGroup>
    </AppSidebar>
  );
}

export function PageBar() {
  const path = usePathname();
  const active = matchDestination(path, destinations);
  const Icon = active?.icon ?? List;
  return <AppHeader title={active?.label ?? 'Details'} icon={<Icon aria-hidden />} />;
}
