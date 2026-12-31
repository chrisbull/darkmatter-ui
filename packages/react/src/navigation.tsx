'use client';
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { ChevronDown, Layers, Menu as Bars, Moon, PanelLeft, Sun, X } from 'lucide-react';
import { useSidebarSize, type SidebarPreferences } from './sidebar.js';
import { part } from './parts.js';
import { useAppearance, type Theme } from './theme.js';
import { cell } from './cell.js';
import { Badge } from './controls.js';
import { RadioGroup } from './forms.js';
import { IconButton } from './icon-button.js';
import * as Dialog from './dialog.js';
import * as Menu from './dropdown-menu.js';

type Choice = { theme?: Theme; onThemeChange?: (theme: Theme) => void; className?: string };
function useChoice(props: Choice) {
  const provider = useAppearance();
  const [local, set] = useState<Theme>('system');
  return [props.theme ?? provider?.theme ?? local, props.onThemeChange ?? provider?.change ?? set] as const;
}
const scheme = '(prefers-color-scheme: dark)';
function listen(change: () => void) {
  const media = matchMedia(scheme);
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
}
export function ThemeToggle(props: Choice) {
  const [theme, choose] = useChoice(props);
  const system = useSyncExternalStore(
    listen,
    () => matchMedia(scheme).matches,
    () => false,
  );
  const dark = theme === 'system' ? system : theme === 'dark';
  const next = dark ? 'light' : 'dark';
  return (
    <IconButton
      className={part('theme-toggle', props.className)}
      label={'Switch to ' + next + ' mode'}
      onClick={() => choose(next)}
    >
      {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </IconButton>
  );
}
export function ThemeSwitch(props: Choice) {
  const [theme, choose] = useChoice(props);
  return (
    <RadioGroup
      className={part('theme-switch', props.className)}
      label="Theme"
      value={theme}
      options={['system', 'light', 'dark'].map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1) }))}
      onChange={(id) => choose(id as Theme)}
    />
  );
}

type Size = ReturnType<typeof useSidebarSize>;
const SidebarState = createContext<Size | null>(null);
type SidebarProps = ComponentProps<'nav'> & {
  header?: ReactNode;
  footer?: ReactNode;
  size?: Size;
  storageKey?: string;
  initial?: Partial<SidebarPreferences>;
  onPreferencesChange?: (prefs: SidebarPreferences) => void;
  drawer?: boolean;
  onDrawerChange?: (open: boolean) => void;
  shortcuts?: boolean;
  onDrawerClose?: () => void;
};
export function AppSidebar({
  header,
  footer,
  children,
  size,
  initial,
  storageKey = 'dm:sidebar',
  onPreferencesChange,
  shortcuts = true,
  drawer,
  onDrawerChange,
  onDrawerClose,
  className,
  ...props
}: SidebarProps) {
  const local = useSidebarSize(size ? undefined : storageKey, initial, onPreferencesChange);
  const state = size ?? local;
  const [open, set] = useState(false);
  const mobile = drawer ?? open;
  const show = onDrawerChange ?? set;
  const [preview, peek] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dragStart = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cancel = () => clearTimeout(timer.current);
  function dismiss() {
    cancel();
    peek(false);
  }
  // Keep keyboard shortcuts scoped to this workspace when a toggle removes
  // the focused divider or pin button.
  const restoreFocus = useRef(false);
  useLayoutEffect(() => {
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    const target = state.pinned
      ? frame.current?.querySelector<HTMLElement>('.dm-sidebar-divider')
      : trigger.current;
    target?.focus({ preventScroll: true });
  }, [state.pinned]);
  function toggle() {
    restoreFocus.current = !!frame.current?.contains(document.activeElement);
    dismiss();
    state.toggle();
  }
  function leave() {
    cancel();
    timer.current = setTimeout(() => {
      if (
        !frame.current?.querySelector('nav:focus-within') &&
        !frame.current?.querySelector('[aria-haspopup][aria-expanded=true]')
      )
        peek(false);
    }, 220);
  }
  useEffect(() => cancel, []);
  useEffect(() => {
    const mq = matchMedia('(width < 768px)');
    const resize = () => {
      dismiss();
      show(false);
    };
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || e.isComposing || e.repeat || e.altKey || e.shiftKey || mobile) return;
      const target = e.target as HTMLElement;
      if (target.closest('input,textarea,select,[contenteditable=true],[role=menu],[role=dialog]')) return;
      const root = frame.current?.closest('.dm-theme') ?? frame.current?.parentElement;
      if (document.querySelectorAll('.dm-sidebar-frame').length > 1 && !root?.contains(target)) return;
      if (e.key === 'Escape' && preview) {
        dismiss();
        trigger.current?.focus();
        return;
      }
      if (shortcuts && (e.metaKey || e.ctrlKey ? e.key.toLowerCase() === 'b' : e.key === '[')) {
        e.preventDefault();
        if (mq.matches) show(true);
        else toggle();
      }
    }
    window.addEventListener('keydown', key);
    window.addEventListener('blur', dismiss);
    mq.addEventListener('change', resize);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('blur', dismiss);
      mq.removeEventListener('change', resize);
    };
  });
  function nav(phone: boolean) {
    return (
      <nav
        aria-label="Workspace"
        {...props}
        className={part('app-sidebar', className)}
        data-preview={(!phone && !state.pinned) || undefined}
        style={{ width: phone ? '100%' : state.width, ...props.style }}
        onClick={(e) => {
          props.onClick?.(e);
          if ((e.target as HTMLElement).closest('a,.dm-sidebar-item:not([aria-haspopup])')) {
            dismiss();
            if (phone) show(false);
          }
        }}
      >
        {header}
        <div className="dm-sidebar-groups">{children}</div>
        {footer}
        {phone && (
          <Dialog.Close asChild>
            <IconButton label="Close navigation" tooltip={false}>
              <X size={16} />
            </IconButton>
          </Dialog.Close>
        )}
      </nav>
    );
  }
  return (
    <SidebarState.Provider value={state}>
      {preview && !state.pinned && !mobile && (
        <div className="dm-sidebar-shade" aria-hidden onClick={dismiss} />
      )}
      <div
        ref={frame}
        className="dm-sidebar-frame"
        data-pinned={state.pinned}
        onPointerEnter={cancel}
        onPointerLeave={() => {
          if (!state.pinned) leave();
        }}
        onBlur={() => {
          if (!state.pinned && !frame.current?.matches(':hover')) leave();
        }}
      >
        {!state.pinned && (
          <>
            <div
              className="dm-sidebar-edge"
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') peek(true);
              }}
            />
            <IconButton
              ref={trigger}
              tooltip={false}
              label="Show sidebar"
              className="dm-sidebar-show"
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') peek(true);
              }}
              onClick={toggle}
            >
              <PanelLeft />
            </IconButton>
          </>
        )}
        {!mobile && (state.pinned || preview) && (
          <>
            {nav(false)}
            <div
              className="dm-divider dm-sidebar-divider"
              {...state.divider}
              aria-label="Resize sidebar"
              title="Drag to resize or click to toggle navigation"
              onPointerDown={(event) => {
                if (event.isPrimary && event.button === 0) dragStart.current = event.clientX;
                state.divider.onPointerDown(event);
              }}
              onPointerMove={(event) => {
                if (dragStart.current !== null && Math.abs(dragStart.current - event.clientX) >= 4)
                  dragStart.current = null;
                state.divider.onPointerMove(event);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') dragStart.current = null;
                state.divider.onKeyDown(event);
              }}
              onPointerUp={(event) => {
                state.divider.onPointerUp(event);
                if (dragStart.current !== null && Math.abs(event.clientX - dragStart.current) < 4) toggle();
                dragStart.current = null;
              }}
              style={!state.pinned ? { left: state.width } : undefined}
            />
          </>
        )}
      </div>
      <Dialog.Root open={mobile} onOpenChange={show}>
        <Dialog.Trigger asChild>
          <IconButton label="Open navigation" className="dm-sidebar-open" tooltip={false}>
            <Bars size={17} />
          </IconButton>
        </Dialog.Trigger>
        <Dialog.Content
          className="dm-sidebar-drawer"
          aria-describedby={undefined}
          onCloseAutoFocus={() => onDrawerClose?.()}
        >
          <Dialog.Title className="dm-visually-hidden">Navigation</Dialog.Title>
          {nav(true)}
        </Dialog.Content>
      </Dialog.Root>
    </SidebarState.Provider>
  );
}
export function SidebarGroup({
  label,
  action,
  children,
  id,
  className,
  ...props
}: ComponentProps<'div'> & { label?: string; action?: ReactNode }) {
  const state = useContext(SidebarState);
  const [closed, set] = useState(false);
  const uid = useId();
  const key = id ?? label ?? uid;
  const folded = state ? state.folded.includes(key) : closed;
  return (
    <div {...props} className={part('sidebar-group', className)}>
      {label && (
        <div className="dm-sidebar-label">
          <button
            type="button"
            aria-controls={uid}
            aria-expanded={!folded}
            onClick={() => (state ? state.toggleGroup(key) : set(!closed))}
          >
            {label}
          </button>
          {action}
        </div>
      )}
      <div id={uid} hidden={folded} className="dm-sidebar-items">
        {children}
      </div>
    </div>
  );
}
type ItemProps = ComponentProps<'button'> & {
  icon?: ReactNode;
  dot?: string;
  count?: number;
  countLabel?: string;
  asChild?: boolean;
};
export function SidebarItem({
  icon,
  dot,
  count,
  countLabel,
  asChild,
  children,
  className,
  ...props
}: ItemProps) {
  const name = part('sidebar-item', className);
  const body = (label: ReactNode) => (
    <>
      {dot ? <i aria-hidden style={{ background: dot }} /> : icon}
      <span>{label}</span>
      {count != null && count > 0 && (
        <Badge aria-label={countLabel ?? count + ' waiting'} role="img">
          {count > 99 ? '99+' : count}
        </Badge>
      )}
    </>
  );
  return asChild ? (
    cell({ asChild, children, className: name, ...props } as Parameters<typeof cell>[0], body)
  ) : (
    <button type="button" {...props} className={name}>
      {body(children)}
    </button>
  );
}
export function AppSwitcher({
  name,
  mark,
  children,
  search,
  create,
  label,
}: {
  name: string;
  mark?: ReactNode;
  children: ReactNode;
  search?: ReactNode;
  create?: ReactNode;
  label?: string;
}) {
  return (
    <>
      <Menu.Root>
        <Menu.Trigger asChild>
          <button type="button" className={part('app-switcher')} aria-label={label ?? name + ' options'}>
            <span className="dm-app-mark" aria-hidden>
              {mark ?? <Layers size={14} />}
            </span>
            <span>{name}</span>
            <ChevronDown size={12} aria-hidden />
          </button>
        </Menu.Trigger>
        <Menu.Content className="dm-app-options">{children}</Menu.Content>
      </Menu.Root>
      {search}
      {create && <span className="dm-sidebar-create">{create}</span>}
    </>
  );
}
