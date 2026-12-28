'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Dialog, Select } from '@darkmatter-ui/react';
import './blocks.css';
import './admin.css';
export type Scope = {
  workspaceKey: string;
  permissionKey?: string;
  state?: 'loading' | 'denied' | 'error';
  onRetry?: () => void | Promise<void>;
};
export type Option = { id: string; label: string };
export function scopeKey(p: Scope, ...keys: unknown[]) {
  return JSON.stringify([p.workspaceKey, p.permissionKey, p.state, ...keys]);
}
// Only recover focus lost to a disappearing/disabled control. Never override a later user choice.
export function recoverFocus(...targets: (HTMLElement | null | undefined)[]) {
  const active = document.activeElement;
  if (
    active instanceof HTMLElement &&
    active !== document.body &&
    !active.matches(':disabled') &&
    active.getClientRects().length
  )
    return;
  for (const target of targets) {
    if (!target?.isConnected || target.matches(':disabled') || !target.getClientRects().length) continue;
    target.focus();
    if (document.activeElement === target) return;
  }
}
// Mount inside a keyed session. A completion never updates another session.
export function useRequest(fallback?: () => HTMLElement | null) {
  const restore = useRef<HTMLElement | null>(null);
  const [completion, complete] = useState(0);
  useLayoutEffect(() => {
    if (restore.current) recoverFocus(restore.current, fallback?.());
    restore.current = null;
  }, [completion]);
  const generation = useRef(0);
  const active = useRef(true),
    busy = useRef(false);
  useLayoutEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const [pending, setPending] = useState(false),
    [failed, setFailed] = useState(false);
  async function run(request: () => unknown, done?: () => void) {
    if (busy.current || !active.current) return;
    const token = generation.current;
    const origin = document.activeElement;
    busy.current = true;
    setPending(true);
    setFailed(false);
    try {
      await request();
      if (active.current && token === generation.current) done?.();
    } catch {
      if (active.current && token === generation.current) setFailed(true);
    } finally {
      busy.current = false;
      if (active.current) {
        // Stale results cannot mutate state, but a filtered-out origin still needs
        // its visible fallback. recoverFocus respects any intervening focus move.
        if (origin instanceof HTMLElement && origin !== document.body) restore.current = origin;
        setPending(false);
        complete((n) => n + 1);
      }
    }
  }
  return {
    pending,
    failed,
    run,
    clear: () => setFailed(false),
    invalidate: () => {
      generation.current++;
      setFailed(false);
    },
  };
}
export function Unavailable({ state, onRetry }: Scope) {
  const req = useRequest();
  return (
    <div className="dm-ui dmx-quiet" role="status">
      {state === 'denied' ? 'Access denied' : state === 'loading' ? 'Loading…' : 'Could not load data'}
      {state === 'error' && onRetry && (
        <Button disabled={req.pending} onClick={() => req.run(onRetry)}>
          Retry
        </Button>
      )}
    </div>
  );
}
export function Filter({
  label,
  options,
  value,
  set,
}: {
  label: string;
  options: readonly Option[];
  value: string;
  set: (value: string) => void;
}) {
  return (
    <Select aria-label={`Filter by ${label}`} value={value} onChange={(e) => set(e.target.value)}>
      <option value="">
        All {label}
        {label === 'status' ? 'es' : 's'}
      </option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}
export function Prompt({
  title,
  description,
  children,
  close,
  busy,
  trigger,
  fallback,
}: {
  title: string;
  description: string;
  children: ReactNode;
  close: () => void;
  busy?: boolean;
  trigger: HTMLElement | null;
  fallback: () => HTMLElement | null;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <Dialog.Content
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          recoverFocus(trigger, fallback());
        }}
      >
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Description>{description}</Dialog.Description>
        {children}
      </Dialog.Content>
    </Dialog.Root>
  );
}
