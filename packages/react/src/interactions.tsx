'use client';
import { useState, useEffect, useId, useRef, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { Search, X } from 'lucide-react';
import { Button, Input, type ButtonProps } from './controls.js';
import { IconButton } from './icon-button.js';
import { useCommandSelection } from './commands.js';
import * as Dialog from './dialog.js';
import * as Tabs from './tabs.js';
import { part } from './parts.js';

export function SubmitButton({
  pendingLabel = 'Saving…',
  disabled,
  children,
  ...props
}: ButtonProps & { pendingLabel?: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button {...props} type="submit" aria-busy={pending} disabled={disabled || pending}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
export function CopyContent({ label, children }: { label: string; children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  const [message, set] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(content.current?.innerText ?? '');
      set('Copied.');
    } catch {
      set('Select the text and copy it manually.');
    }
  }
  return (
    <section className={part('copy-content')}>
      <Button onClick={copy}>Copy {label}</Button> <span role="status">{message}</span>
      <div ref={content}>{children}</div>
    </section>
  );
}
export function LiveTime({ at, initial, locale = 'en' }: { at: number; initial: number; locale?: string }) {
  const [now, set] = useState(initial);
  useEffect(() => {
    function update() {
      set(Date.now());
    }
    update();
    const timer = setInterval(update, 1000 * 30);
    return () => clearInterval(timer);
  }, []);
  const minutes = Math.round((at - now) / 60000);
  const unit = Math.abs(minutes) >= 1440 ? 'day' : Math.abs(minutes) >= 60 ? 'hour' : 'minute';
  const date = new Date(at).toISOString();
  return (
    <time className={part('live-time')} dateTime={date} title={date}>
      {new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
        Math.round(minutes / { day: 1440, hour: 60, minute: 1 }[unit]),
        unit,
      )}
    </time>
  );
}

type Tab = { id: string; label: ReactNode; link?: React.ReactElement };
export function NavigationTabs({
  label,
  items,
  value,
  onChange,
  actions,
}: {
  label: string;
  items: readonly Tab[];
  value: string;
  onChange: (id: string) => void;
  actions?: ReactNode;
}) {
  return (
    <nav className={part('navigation-tabs')} aria-label={label}>
      <Tabs.Root value={value} onValueChange={onChange} activationMode="manual">
        <Tabs.List aria-label={label}>
          {items.map((item) => (
            <Tabs.Trigger
              asChild={!!item.link}
              key={item.id}
              value={item.id}
              aria-controls={undefined}
              onKeyDown={(e) => {
                if (item.link && e.key === ' ') {
                  e.preventDefault();
                  e.currentTarget.click();
                }
              }}
            >
              {item.link ?? item.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs.Root>
      {actions}
    </nav>
  );
}
function useFragment() {
  const [fragment, set] = useState('');
  useEffect(() => {
    function update() {
      set(location.hash.slice(1));
    }
    update();
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    return () => {
      window.removeEventListener('hashchange', update);
      window.removeEventListener('popstate', update);
    };
  }, []);
  return fragment;
}
export function WorkspaceSections({
  items,
  label = 'Sections',
}: {
  label?: string;
  items: readonly (Tab & { content: ReactNode })[];
}) {
  const fragment = useFragment();
  const [current, set] = useState(items[0]?.id);
  useEffect(() => {
    const target = document.getElementById(fragment);
    const id = target?.closest('[data-dm-pane]')?.id ?? fragment;
    set(items.some((item) => item.id === id) ? id : items[0]?.id);
    if (target && id !== fragment) requestAnimationFrame(() => target.scrollIntoView({ block: 'nearest' }));
  }, [fragment, items]);
  return (
    <div className={part('workspace-sections')}>
      <NavigationTabs
        label={label}
        value={current}
        onChange={set}
        items={items.map((item) => ({ ...item, link: <a href={'#' + item.id}>{item.label}</a> }))}
      />
      {items.map((item) => (
        <section key={item.id} id={item.id} data-dm-pane="" hidden={current !== item.id}>
          {item.content}
        </section>
      ))}
    </div>
  );
}
export function WorkspaceDialog({
  name,
  title,
  children,
  open,
  onDismiss,
  trigger,
}: {
  name?: string;
  title: string;
  children: ReactNode;
  open?: boolean;
  onDismiss?: () => void;
  trigger?: React.ReactElement;
}) {
  const hash = useFragment();
  const [local, set] = useState(false);
  const previous = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (name) set(hash === name);
  }, [hash, name]);
  function change(next: boolean) {
    if (name && next) location.hash = name;
    if (!next) {
      if (name && location.hash === '#' + name)
        history.replaceState(history.state, '', location.pathname + location.search);
      onDismiss?.();
    }
    set(next);
  }
  return (
    <Dialog.Root open={open ?? local} onOpenChange={change}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Content
        className="dm-workspace-dialog"
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          previous.current = document.activeElement as HTMLElement;
        }}
        onCloseAutoFocus={(event) => {
          if (!trigger && previous.current) {
            event.preventDefault();
            previous.current.focus();
          }
        }}
      >
        <header>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Close asChild>
            <IconButton tooltip={false} label="Close">
              <X size={16} />
            </IconButton>
          </Dialog.Close>
        </header>
        {children}
      </Dialog.Content>
    </Dialog.Root>
  );
}
export function NavSearch({
  items,
  label = 'Search',
}: {
  label?: string;
  items: readonly { id: string; label: string; run: () => void }[];
}) {
  const [open, set] = useState(false);
  const [query, filter] = useState('');
  const results = items.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  function run(item: (typeof items)[number]) {
    set(false);
    filter('');
    item.run();
  }
  const selection = useCommandSelection(results, run);
  const uid = useId();
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!e.defaultPrevented && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        set(true);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return (
    <Dialog.Root open={open} onOpenChange={set}>
      <Dialog.Trigger asChild>
        <IconButton label={label} tooltip={false}>
          <Search size={16} />
        </IconButton>
      </Dialog.Trigger>
      <Dialog.Content className="dm-nav-search" aria-describedby={undefined}>
        <Dialog.Title>{label}</Dialog.Title>
        <Input
          role="combobox"
          aria-label={label}
          aria-expanded
          aria-controls={uid}
          aria-activedescendant={results.length ? uid + selection.selected : undefined}
          value={query}
          onChange={(e) => {
            selection.setIndex(0);
            filter(e.target.value);
          }}
          onKeyDown={selection.onKeyDown}
        />
        <div id={uid} role="listbox" aria-label="Results">
          {results.map((item, i) => (
            <Button
              key={item.id}
              tabIndex={-1}
              variant="ghost"
              id={uid + i}
              role="option"
              aria-selected={selection.selected === i}
              onClick={() => run(item)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        {!results.length && <p role="status">No results</p>}
        <Dialog.Close asChild>
          <Button>Close</Button>
        </Dialog.Close>
      </Dialog.Content>
    </Dialog.Root>
  );
}
