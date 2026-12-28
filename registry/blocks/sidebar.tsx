'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Button,
  Checkbox,
  Dialog,
  DropdownMenu as Menu,
  IconButton,
  Popover,
  useSidebarSize,
} from '@darkmatter-ui/react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Ellipsis,
  Menu as MenuIcon,
  Orbit,
  PanelLeft,
  Search,
  Settings2,
  SquarePen,
  X,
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
  size,
  drawer,
  onDrawerChange,
}: Props) {
  const [hidden, setHidden] = useState<string[]>([]);
  const [preview, setPreview] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const next = useRef<(() => void) | undefined>(undefined);
  const opener = useRef<HTMLButtonElement>(null);
  const edge = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!size.pinned && document.activeElement === document.body) edge.current?.focus({ preventScroll: true });
  }, [size.pinned]);
  const groups = Array.from(new Set(items.map((item) => item.group)));
  function dismiss() {
    clearTimeout(timer.current);
    setPreview(false);
  }
  useEffect(() => {
    dismiss();
    return () => clearTimeout(timer.current);
  }, [size.pinned, current]);
  useEffect(() => {
    const mq = matchMedia('(min-width:768px)');
    const close = () => {
      if (mq.matches) onDrawerChange(false);
      dismiss();
    };
    mq.addEventListener('change', close);
    return () => mq.removeEventListener('change', close);
  }, [onDrawerChange]);
  useEffect(() => {
    if (!preview) return;
    const scope = frame.current?.closest<HTMLElement>('.dm-theme') ?? frame.current;
    function escape(event: KeyboardEvent) {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        event.isComposing ||
        (event.target as HTMLElement).closest('[role=dialog],[role=menu],input,textarea')
      )
        return;
      event.preventDefault();
      dismiss();
      edge.current?.focus({ preventScroll: true });
    }
    scope?.addEventListener('keydown', escape);
    return () => scope?.removeEventListener('keydown', escape);
  }, [preview]);
  function leave() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (
        !panel.current?.contains(document.activeElement) &&
        !panel.current?.querySelector('[aria-haspopup][aria-expanded=true]')
      )
        setPreview(false);
    }, 220);
  }
  function finish(run: () => void) {
    dismiss();
    if (drawer) {
      next.current = run;
      onDrawerChange(false);
    } else run();
  }
  function contents(mobile: boolean) {
    return (
      <>
        <div className="dmx-line dmx-brand">
          <Menu.Root>
            <Menu.Trigger asChild>
              <Button
                variant="ghost"
                aria-label={`Switch workspace: ${spaces.find((s) => s.id === space)?.name}`}
              >
                <span className="dmx-logo">
                  <Orbit size={16} />
                </span>
                <strong>{spaces.find((s) => s.id === space)?.name}</strong>
                <ChevronsUpDown size={13} />
              </Button>
            </Menu.Trigger>
            <Menu.Content align="start">
              <Menu.Label>Workspaces</Menu.Label>
              {spaces.map((s) => (
                <Menu.Item key={s.id} onSelect={() => finish(() => onSpaceChange(s.id))}>
                  {s.name}
                  {s.id === space && <Check size={14} />}
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu.Root>
          <IconButton label="Search" onClick={() => finish(onSearch)}>
            <Search size={16} />
          </IconButton>
          {onCreate && (
            <IconButton label="Create issue" onClick={() => finish(onCreate)}>
              <SquarePen size={16} />
            </IconButton>
          )}
          {mobile && (
            <Dialog.Close asChild>
              <IconButton label="Close navigation">
                <X size={16} />
              </IconButton>
            </Dialog.Close>
          )}
        </div>
        <div className="dmx-groups">
          {groups.map((group) => {
            const links = items.filter((item) => item.group === group && !hidden.includes(item.id));
            const folded = !!group && size.folded.includes(group);
            return (
              <div className="dmx-group" key={group ?? ''}>
                {group && (
                  <div className="dmx-line dmx-team">
                    <Button variant="ghost" aria-expanded={!folded} onClick={() => size.toggleGroup(group)}>
                      {folded ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                      {group}
                    </Button>
                    <Menu.Root>
                      <Menu.Trigger asChild>
                        <IconButton label={`Open ${group} menu`}>
                          <Ellipsis size={15} />
                        </IconButton>
                      </Menu.Trigger>
                      <Menu.Content align="start">
                        {items
                          .filter((item) => item.group === group)
                          .map((item) => (
                            <Menu.Item key={item.id} onSelect={() => finish(() => onNavigate(item.id))}>
                              <item.icon size={15} />
                              {item.label}
                            </Menu.Item>
                          ))}
                      </Menu.Content>
                    </Menu.Root>
                  </div>
                )}
                {!folded &&
                  links.map((item) => (
                    <Button
                      key={item.id}
                      variant="ghost"
                      className="dmx-link"
                      aria-current={current === item.id ? 'page' : undefined}
                      onClick={() => finish(() => onNavigate(item.id))}
                    >
                      <item.icon size={16} />
                      {item.label}
                      {item.count !== undefined && <span>{item.count}</span>}
                    </Button>
                  ))}
              </div>
            );
          })}
          <Popover.Root>
            <Popover.Trigger asChild>
              <Button variant="ghost" className="dmx-link">
                <Ellipsis size={16} />
                More
              </Button>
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
        </div>
        <div className="dmx-footer">
          {footer}
          {!mobile && (
            <IconButton
              label={size.pinned ? 'Hide sidebar' : 'Pin sidebar'}
              onClick={() => {
                size.toggle();
                if (size.pinned) requestAnimationFrame(() => edge.current?.focus());
              }}
            >
              <PanelLeft size={16} />
            </IconButton>
          )}
        </div>
      </>
    );
  }
  return (
    <>
      <div ref={frame} className="dmx-desktop">
        {!size.pinned && (
          <div
            className="dmx-edge"
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') {
                clearTimeout(timer.current);
                setPreview(true);
                if (document.activeElement === document.body) edge.current?.focus({ preventScroll: true });
              }
            }}
            onPointerLeave={leave}
          ></div>
        )}
        {!size.pinned && (
          <IconButton
            tooltip={false}
            ref={edge}
            label="Show sidebar"
            className="dmx-show"
            onClick={size.toggle}
          >
            <PanelLeft size={16} />
          </IconButton>
        )}
        {(size.pinned || preview) && (
          <nav
            ref={panel}
            aria-label="Workspace"
            style={{ width: size.width }}
            className="dmx-nav"
            data-preview={!size.pinned || undefined}
            onPointerEnter={() => clearTimeout(timer.current)}
            onPointerLeave={() => {
              if (!size.pinned) leave();
            }}
            onBlur={() => {
              if (!size.pinned && !panel.current?.matches(':hover')) leave();
            }}
          >
            {contents(false)}
          </nav>
        )}
        {size.pinned && <div className="dm-divider" {...size.divider} aria-label="Resize sidebar" />}
      </div>
      <Dialog.Root open={drawer} onOpenChange={onDrawerChange}>
        <Dialog.Trigger asChild>
          <IconButton ref={opener} label="Open navigation" className="dmx-nav-toggle">
            <MenuIcon size={17} />
          </IconButton>
        </Dialog.Trigger>
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            if (!next.current) return;
            event.preventDefault();
            opener.current?.focus();
            const run = next.current;
            next.current = undefined;
            run();
          }}
          className="dmx-drawer"
          aria-describedby={undefined}
        >
          <Dialog.Title className="dmx-sr">Navigation</Dialog.Title>
          <nav aria-label="Workspace" className="dmx-nav">
            {contents(true)}
          </nav>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
