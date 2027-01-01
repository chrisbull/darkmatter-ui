'use client';
import { useState } from 'react';
import { Home, List, Plus, Map, ArrowRight, Settings } from 'lucide-react';
import {
  AppShell,
  AppHeader,
  AppSidebar,
  AppSwitcher,
  HeaderAction,
  SidebarGroup,
  SidebarItem,
  SidebarHeader,
  SidebarFooter,
  StatusBar,
  StatusChip,
  ThemeProvider,
  ThemeToggle,
  Container,
  PageTitle,
  StatGroup,
  Stat,
  SectionCard,
  ListRow,
  Rows,
  SectionLabel,
  KeyValueRow,
  MeterRow,
  OverviewGrid,
  DropdownMenu,
  IconButton,
  WorkspaceDialog,
  ThemeSwitch,
  NavSearch,
} from '@darkmatter-ui/react';

export default function Example() {
  const [selected, choose] = useState(0);
  const [page, visit] = useState('Overview');
  const [open, show] = useState(false);
  const metrics = ['Routes', 'Surveys', 'Notes', 'Reviews'];
  const nav = (
    <AppSidebar
      storageKey="atlas:preview"
      header={
        <SidebarHeader>
          <AppSwitcher
            name="Atlas"
            mark={<Map size={14} />}
            search={
              <NavSearch
                items={['Overview', 'Collection'].map((label) => ({
                  id: label,
                  label,
                  run: () => visit(label),
                }))}
              />
            }
            create={
              <IconButton label="New map" onClick={() => visit('New map')}>
                <Plus />
              </IconButton>
            }
          >
            <DropdownMenu.Item onSelect={() => show(true)}>Appearance</DropdownMenu.Item>
          </AppSwitcher>
        </SidebarHeader>
      }
      footer={
        <SidebarFooter>
          <SidebarItem
            icon={<Settings />}
            aria-current={page === 'Settings' ? 'page' : undefined}
            onClick={() => visit('Settings')}
          >
            Settings
          </SidebarItem>
          <ThemeToggle />
        </SidebarFooter>
      }
    >
      <SidebarGroup>
        <SidebarItem
          icon={<Home />}
          aria-current={page === 'Overview' ? 'page' : undefined}
          onClick={() => visit('Overview')}
        >
          Overview
        </SidebarItem>
        <SidebarItem icon={<List />} count={122} onClick={() => visit('Collection')}>
          Collection
        </SidebarItem>
      </SidebarGroup>
      <SidebarGroup
        label="Saved views"
        action={
          <IconButton label="Add view" onClick={() => visit('New view')}>
            <Plus size={14} />
          </IconButton>
        }
      >
        <SidebarItem dot="var(--dm-success)" onClick={() => visit('Coast')}>
          Coast
        </SidebarItem>
        <SidebarItem dot="var(--dm-warning)" onClick={() => visit('Forest')}>
          Forest
        </SidebarItem>
      </SidebarGroup>
    </AppSidebar>
  );
  return (
    <ThemeProvider>
      <AppShell
        mainId="content"
        sidebar={nav}
        header={
          <AppHeader
            title={page}
            icon={<Home />}
            actions={<HeaderAction onClick={() => show(true)}>Appearance</HeaderAction>}
          />
        }
        status={
          <StatusBar>
            <StatusChip tone="success">Online</StatusChip>
            <StatusChip>Local workspace</StatusChip>
          </StatusBar>
        }
      >
        <Container>
          <PageTitle>{page}</PageTitle>
          <StatGroup>
            {metrics.map((name, i) => (
              <Stat key={name} selected={selected === i} value={[24, 8, 36, 4][i]} hint="This month" asChild>
                <button type="button" aria-pressed={selected === i} onClick={() => choose(i)}>
                  {name}
                </button>
              </Stat>
            ))}
          </StatGroup>
          <OverviewGrid
            rail={
              <SectionCard title={metrics[selected]}>
                <MeterRow label="Complete" value={[75, 50, 60, 25][selected]} />
                <KeyValueRow label="Due today" value={2} tone="warning" />
              </SectionCard>
            }
          >
            <SectionCard title="Up next" count={2} action={<a href="#all">View all</a>}>
              <SectionLabel>Fieldwork</SectionLabel>
              <Rows>
                <ListRow slot={<Map size={18} />} time="9 AM" meta="Trail survey" asChild>
                  <a href="#north">Northern trail</a>
                </ListRow>
                <ListRow slot={<Map size={18} />} time="2 PM" meta="Check markers" asChild>
                  <a href="#west">West ridge</a>
                </ListRow>
              </Rows>
            </SectionCard>
            <SectionCard id="all" title="Recent activity">
              <ListRow
                title="River bend updated"
                meta="Field notes"
                time="1h"
                after={
                  <a href="#river" aria-label="Open River bend">
                    <ArrowRight size={14} />
                  </a>
                }
              />
            </SectionCard>
          </OverviewGrid>
        </Container>
        <WorkspaceDialog title="Appearance" open={open} onDismiss={() => show(false)}>
          <ThemeSwitch />
        </WorkspaceDialog>
      </AppShell>
    </ThemeProvider>
  );
}
