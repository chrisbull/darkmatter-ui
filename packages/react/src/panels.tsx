'use client';
import { useComposedRefs } from '@radix-ui/react-compose-refs';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import * as Dialog from './dialog.js';
import { Button } from './controls.js';
import { useValue } from './state.js';
import { part } from './parts.js';
export type PanelProps = Omit<ComponentProps<typeof Dialog.Content>, 'title'> &
  Pick<ComponentProps<typeof Dialog.Root>, 'open' | 'defaultOpen' | 'onOpenChange' | 'modal'> & {
    title: string;
    trigger?: ReactNode;
    description: ReactNode;
    disabled?: boolean;
  };
export type AlertDialogProps = Omit<PanelProps, 'modal'> & { onConfirm: () => void; confirmLabel: string };
const deferred = new WeakSet<KeyboardEvent>();
function Panel({
  title,
  trigger,
  description,
  children,
  open,
  defaultOpen,
  onOpenChange,
  modal,
  disabled,
  className,
  kind,
  onOpenAutoFocus,
  onInteractOutside,
  onPointerDownOutside,
  onConfirm,
  confirmLabel,
  ref,
  onEscapeKeyDown,
  onKeyDown,
  ...content
}: PanelProps & { kind: 'sheet' | 'drawer' | 'confirm'; onConfirm?: () => void; confirmLabel?: string }) {
  const [visible, show] = useValue(open, defaultOpen ?? false, onOpenChange);
  const panel = useRef<HTMLDivElement>(null);
  const merged = useComposedRefs(ref, panel);
  const cancel = useRef<HTMLButtonElement>(null);
  const alert = kind === 'confirm';
  return (
    <Dialog.Root open={visible} onOpenChange={show} modal={alert || modal}>
      <Dialog.Trigger asChild>
        <Button disabled={disabled}>{trigger ?? title}</Button>
      </Dialog.Trigger>
      <Dialog.Content
        {...content}
        ref={merged}
        onEscapeKeyDown={(event) => {
          // Focus can move into a nested portal before Radix hands off its capture listener.
          if (modal !== false && event.target instanceof Element && !panel.current?.contains(event.target)) {
            deferred.add(event);
            event.preventDefault();
            return;
          }
          onEscapeKeyDown?.(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (
            modal !== false &&
            event.key === 'Escape' &&
            event.currentTarget.contains(event.target as Node) &&
            !event.nativeEvent.isComposing &&
            event.keyCode !== 229 &&
            deferred.has(event.nativeEvent)
          ) {
            const key = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
            onEscapeKeyDown?.(key);
            if (!key.defaultPrevented) show(false);
          }
        }}
        className={part(kind, className)}
        role={alert ? 'alertdialog' : 'dialog'}
        onOpenAutoFocus={(e) => {
          onOpenAutoFocus?.(e);
          if (alert && !e.defaultPrevented) {
            e.preventDefault();
            cancel.current?.focus();
          }
        }}
        onInteractOutside={(e) => {
          onInteractOutside?.(e);
          if (alert) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          onPointerDownOutside?.(e);
          if (alert) e.preventDefault();
        }}
      >
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Description>{description}</Dialog.Description>
        {children}
        <div className="dm-cluster">
          <Dialog.Close asChild>
            <Button ref={cancel}>{alert ? 'Cancel' : 'Close'}</Button>
          </Dialog.Close>
          {alert && (
            <Dialog.Close asChild>
              <Button variant="danger" disabled={disabled} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </Dialog.Close>
          )}
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
export function Sheet(props: PanelProps) {
  return <Panel {...props} kind="sheet" />;
}
export function Drawer(props: PanelProps) {
  return <Panel {...props} kind="drawer" />;
}
export function AlertDialog(props: AlertDialogProps) {
  return <Panel {...props} kind="confirm" />;
}
