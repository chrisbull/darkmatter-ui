'use client';
import { useRef, useState, type ReactNode } from 'react';
import {
  AppSidebar,
  AppSwitcher,
  SidebarHeader,
  SidebarFooter,
  SidebarItem,
  SidebarGroup,
  Checkbox,
  DropdownMenu as Menu,
  IconButton,
  Popover,
  useSidebarSize,
} from '@darkmatter-ui/react';
import {
  Check,
  Ellipsis,
  Orbit,
  PanelLeft,
  Search,
  Settings2,
  SquarePen,
  type LucideIcon,
} from 'lucide-react';
import './blocks.css';

export type Destination = { id: string; label: string; icon: LucideIcon; group?: string; count?: number };
export type Space = { id: string; name: string };
type Props = {
  items: readonly Destination[];
  current: string;
  onNavigate: (id: string) => void;
  spaces: readonly Space[];
  space: string;
  onSpaceChange: (id: string) => void;
  onSearch: () => void;
  onCreate?: () => void;
  footer?: ReactNode;
  shortcuts?: boolean;
  size: ReturnType<typeof useSidebarSize>;
  drawer: boolean;
  onDrawerChange: (open: boolean) => void;
};

export function Sidebar({
  items,
  current,
  onNavigate,
  spaces,
  space,
  onSpaceChange,
  onSearch,
  onCreate,
  footer,
  shortcuts,
  size,
  drawer,
  onDrawerChange,
}: Props) {
  const [hidden, setHidden] = useState<string[]>([]);
  const next = useRef<(() => void) | undefined>(undefined);
  const groups = Array.from(new Set(items.map((item) => item.group)));
  const name = spaces.find((s) => s.id === space)?.name ?? 'Workspace';
  function finish(run: () => void) {
    if (drawer) {
      next.current = run;
      onDrawerChange(false);
    } else run();
  }
  return (
    <AppSidebar
      shortcuts={shortcuts}
      size={size}
      drawer={drawer}
      onDrawerChange={onDrawerChange}
      onDrawerClose={() => {
        const run = next.current;
        next.current = undefined;
        if (run) requestAnimationFrame(run);
      }}
      header={
        <SidebarHeader>
          <AppSwitcher
            name={name}
            label={'Switch workspace: ' + name}
            mark={<Orbit size={16} />}
            search={
              <IconButton label="Search" onClick={() => finish(onSearch)}>
                <Search />
              </IconButton>
            }
            create={
              onCreate && (
                <IconButton label="Create issue" onClick={() => finish(onCreate)}>
                  <SquarePen />
                </IconButton>
              )
            }
          >
            <Menu.Label>Workspaces</Menu.Label>
            {spaces.map((s) => (
              <Menu.Item key={s.id} onSelect={() => finish(() => onSpaceChange(s.id))}>
                {s.name}
                {s.id === space && <Check size={14} />}
              </Menu.Item>
            ))}
          </AppSwitcher>
        </SidebarHeader>
      }
      footer={
        <SidebarFooter>
          {footer}
          <IconButton
            className="dmx-pin"
            label={size.pinned ? 'Hide sidebar' : 'Pin sidebar'}
            onClick={size.toggle}
          >
            <PanelLeft size={16} />
          </IconButton>
        </SidebarFooter>
      }
    >
      {groups.map((group) => {
        const entries = items.filter((item) => item.group === group);
        return (
          <SidebarGroup
            key={group ?? ''}
            label={group}
            action={
              group && (
                <Menu.Root>
                  <Menu.Trigger asChild>
                    <IconButton label={`Open ${group} menu`}>
                      <Ellipsis size={15} />
                    </IconButton>
                  </Menu.Trigger>
                  <Menu.Content align="start">
                    {entries.map((item) => (
                      <Menu.Item key={item.id} onSelect={() => finish(() => onNavigate(item.id))}>
                        <item.icon size={15} />
                        {item.label}
                      </Menu.Item>
                    ))}
                  </Menu.Content>
                </Menu.Root>
              )
            }
          >
            {entries
              .filter((item) => !hidden.includes(item.id))
              .map((item) => (
                <SidebarItem
                  key={item.id}
                  icon={<item.icon aria-hidden />}
                  count={item.count}
                  aria-current={current === item.id ? 'page' : undefined}
                  onClick={() => finish(() => onNavigate(item.id))}
                >
                  {item.label}
                </SidebarItem>
              ))}
          </SidebarGroup>
        );
      })}
      <Popover.Root>
        <Popover.Trigger asChild>
          <SidebarItem icon={<Ellipsis />}>More</SidebarItem>
        </Popover.Trigger>
        <Popover.Content aria-label="Customize navigation" align="start">
          <strong className="dmx-line">
            <Settings2 size={15} /> Show in sidebar
          </strong>
          {items.map((item) => (
            <label className="dmx-choice" key={item.id}>
              <Checkbox
                checked={!hidden.includes(item.id)}
                onCheckedChange={(show) =>
                  setHidden(show ? hidden.filter((id) => id !== item.id) : [...hidden, item.id])
                }
              />
              {item.label}
            </label>
          ))}
        </Popover.Content>
      </Popover.Root>
    </AppSidebar>
  );
}
