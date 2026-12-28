'use client';
import { useComposedRefs } from '@radix-ui/react-compose-refs';
import { useId, useRef, useState, useEffect, type ComponentProps } from 'react';
import { Button, Input } from './controls.js';
import { Textarea } from './forms.js';
import { useValue } from './state.js';
import { part } from './parts.js';
export type InlineEditProps = Omit<ComponentProps<'div'>, 'defaultValue'> & {
  label: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  multiline?: boolean;
  onSave: (text: string) => void | Promise<void>;
};
export function InlineEdit({
  label,
  value,
  defaultValue = '',
  disabled,
  multiline,
  onSave,
  className,
  ...props
}: InlineEditProps) {
  const [saved, commit] = useValue(value, defaultValue);
  const [draft, edit] = useState<string | null>(null);
  const [error, fail] = useState(false);
  const [busy, pending] = useState(false);
  const lock = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const merged = useComposedRefs(group, props.ref);
  const restore = useRef(false);
  const id = useId();
  useEffect(() => {
    if (draft === null && restore.current) {
      restore.current = false;
      const doc = trigger.current?.ownerDocument;
      if (doc && doc.activeElement === doc.body) trigger.current?.focus();
    }
  }, [draft]);
  function close() {
    const root = group.current;
    restore.current = !!root && root.contains(root.ownerDocument.activeElement);
    edit(null);
    fail(false);
  }
  async function save() {
    if (disabled || draft === null || lock.current) return;
    lock.current = true;
    pending(true);
    fail(false);
    try {
      await onSave(draft);
      commit(draft);
      close();
    } catch {
      fail(true);
    } finally {
      pending(false);
      lock.current = false;
    }
  }
  const Editor = multiline ? Textarea : Input;
  return (
    <div {...props} ref={merged} className={part('cluster', className)}>
      {draft === null ? (
        <Button
          ref={trigger}
          disabled={disabled}
          aria-label={`Edit ${label}: ${saved || label}`}
          onClick={() => edit(saved)}
        >
          {saved || label}
        </Button>
      ) : (
        <>
          <Editor
            data-dm-escape="editor"
            autoFocus
            aria-label={label}
            aria-invalid={error}
            aria-describedby={error ? id : undefined}
            value={draft}
            disabled={disabled}
            readOnly={busy}
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.keyCode === 229 || busy) return;
              if (e.key === 'Escape') {
                e.stopPropagation();
                e.preventDefault();
                close();
              }
              if (!multiline && e.key === 'Enter') {
                e.preventDefault();
                void save();
              }
            }}
          />
          {error && (
            <span role="alert" id={id} className="dm-error">
              Save failed
            </span>
          )}
          {/* Native disabling blurs a focused Save before the promise settles.
              Keep its focus, but skip it on Tab and guard activation in save(). */}
          <Button
            disabled={disabled}
            aria-disabled={busy || undefined}
            data-disabled={busy ? '' : undefined}
            tabIndex={busy ? -1 : undefined}
            onClick={save}
          >
            Save
          </Button>
          <Button disabled={busy} onClick={close}>
            Cancel
          </Button>
        </>
      )}
    </div>
  );
}
