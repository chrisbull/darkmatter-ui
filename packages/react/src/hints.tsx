'use client';
import { useRef, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Button, type ButtonProps } from './controls.js';
import * as Menu from './dropdown-menu.js';
import * as Popover from './popover.js';
import { part } from './parts.js';
import { useValue } from './state.js';
type Visibility = { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void };
export type ContextMenuProps = ButtonProps &
  Visibility & { items: readonly { label: string; disabled?: boolean; onSelect: () => void }[] };
export function ContextMenu({
  items,
  open,
  defaultOpen = false,
  onOpenChange,
  onContextMenu,
  onKeyDown,
  disabled,
  ...props
}: ContextMenuProps) {
  const [visible, show] = useValue(open, defaultOpen, onOpenChange);
  return (
    <Menu.Root open={visible && !disabled} onOpenChange={show}>
      <Menu.Trigger asChild>
        <Button
          {...props}
          disabled={disabled}
          onContextMenu={(e) => {
            onContextMenu?.(e);
            if (!disabled && !e.defaultPrevented) {
              e.preventDefault();
              e.currentTarget.focus();
              show(true);
            }
          }}
          onKeyDown={(e) => {
            onKeyDown?.(e);
            if (!e.defaultPrevented && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) {
              e.preventDefault();
              show(true);
            }
          }}
        />
      </Menu.Trigger>
      <Menu.Content>
        {items.map((item) => (
          <Menu.Item key={item.label} disabled={item.disabled} onSelect={item.onSelect}>
            {item.label}
          </Menu.Item>
        ))}
      </Menu.Content>
    </Menu.Root>
  );
}
export type HoverCardProps = ButtonProps & Visibility & { details: ReactNode; label: string };
export function HoverCard({
  label,
  details,
  open,
  defaultOpen = false,
  onOpenChange,
  disabled,
  onMouseEnter,
  onMouseLeave,
  onBlur,
  onFocus,
  onClick,
  ...props
}: HoverCardProps) {
  const [visible, show] = useValue(open, defaultOpen, onOpenChange);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const focused = useRef(false);
  const triggerHovered = useRef(false);
  const contentHovered = useRef(false);
  function hovered() {
    return triggerHovered.current || contentHovered.current;
  }
  function stop() {
    clearTimeout(timer.current);
  }
  useEffect(() => stop, []);
  useEffect(() => {
    // Dismissal can unmount hovered content without a mouseleave event.
    if (!visible || disabled) contentHovered.current = false;
  }, [visible, disabled]);
  function reveal() {
    stop();
    if (!disabled && !visible) show(true);
  }
  function leave() {
    stop();
    timer.current = setTimeout(() => {
      if (!focused.current && !hovered()) show(false);
    }, 180);
  }
  return (
    <Popover.Root open={visible && !disabled} onOpenChange={show}>
      <Popover.Trigger asChild>
        <Button
          {...props}
          disabled={disabled}
          onFocus={(e) => {
            focused.current = true;
            onFocus?.(e);
            reveal();
          }}
          onBlur={(e) => {
            focused.current = false;
            onBlur?.(e);
            leave();
          }}
          onMouseEnter={(e) => {
            triggerHovered.current = true;
            onMouseEnter?.(e);
            reveal();
          }}
          onMouseLeave={(e) => {
            triggerHovered.current = false;
            onMouseLeave?.(e);
            leave();
          }}
          onClick={(e) => {
            onClick?.(e);
            if (!e.defaultPrevented) {
              e.preventDefault();
              reveal();
            }
          }}
        />
      </Popover.Trigger>
      <Popover.Content
        aria-label={label}
        onFocusOutside={(event) => {
          if (hovered()) event.preventDefault();
        }}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
        onMouseEnter={() => {
          contentHovered.current = true;
          stop();
        }}
        onMouseLeave={() => {
          contentHovered.current = false;
          leave();
        }}
        onFocus={() => {
          focused.current = true;
          stop();
        }}
        onBlur={() => {
          focused.current = false;
          leave();
        }}
      >
        {details}
      </Popover.Content>
    </Popover.Root>
  );
}
export type ToastProps = ComponentProps<'div'> & Visibility & { duration?: number };
export function Toast({
  open,
  defaultOpen = true,
  onOpenChange,
  duration = 5000,
  children,
  className,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...props
}: ToastProps) {
  const [visible, show] = useValue(open, defaultOpen, onOpenChange);
  const [hover, hold] = useState(false);
  const [focus, keep] = useState(false);
  const remaining = useRef(duration);
  const close = useRef(show);
  useEffect(() => {
    close.current = show;
  });
  useEffect(() => {
    remaining.current = duration;
    if (!visible) {
      hold(false);
      keep(false);
    }
  }, [duration, visible]);
  useEffect(() => {
    if (!visible || hover || focus || duration <= 0) return;
    const start = performance.now();
    const timer = setTimeout(() => close.current(false), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= performance.now() - start;
    };
  }, [visible, hover, focus, duration]);
  return (
    <div
      {...props}
      className={part('toast', className)}
      onMouseEnter={(e) => {
        onMouseEnter?.(e);
        hold(true);
      }}
      onMouseLeave={(e) => {
        onMouseLeave?.(e);
        hold(false);
      }}
      onFocus={(e) => {
        onFocus?.(e);
        keep(true);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        if (!e.currentTarget.contains(e.relatedTarget)) keep(false);
      }}
    >
      <span role="status">{visible ? children : null}</span>
      {visible && (
        <Button onClick={() => show(false)} aria-label="Dismiss notification">
          Dismiss
        </Button>
      )}
    </div>
  );
}
