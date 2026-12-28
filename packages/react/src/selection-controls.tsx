'use client';
import type { ComponentProps } from 'react';
import { X } from 'lucide-react';
import { Button } from './controls.js';
import { IconButton } from './icon-button.js';
import { part } from './parts.js';

export type FilterChipProps = Omit<ComponentProps<'span'>, 'children'> & {
  field: string;
  operator: string;
  value: string;
  onEdit: () => void;
  onRemove: () => void;
  disabled?: boolean;
};
export function FilterChip({
  field,
  operator,
  value,
  onEdit,
  onRemove,
  disabled,
  className,
  ...props
}: FilterChipProps) {
  const label = `${field} ${operator} ${value}`;
  return (
    <span {...props} className={part('filter-chip', className)}>
      <Button variant="ghost" disabled={disabled} aria-label={`Edit ${label}`} onClick={onEdit}>
        <span>
          {field} <span className="dm-operator">{operator}</span> {value}
        </span>
      </Button>
      <IconButton label={`Remove ${label}`} disabled={disabled} onClick={onRemove}>
        <X size={13} />
      </IconButton>
    </span>
  );
}

export type SelectionBarProps = ComponentProps<'div'> & {
  count: number;
  onClear: () => void;
  busy?: boolean;
  retry?: { count: number; run: () => void };
};
export function SelectionBar({
  count,
  onClear,
  busy,
  retry,
  children,
  className,
  ...props
}: SelectionBarProps) {
  return (
    <div role="group" aria-label="Selection" {...props} className={part('selection-bar', className)}>
      <span role="status" aria-atomic="true">
        {count} selected{busy ? ' · Updating…' : ''}
      </span>
      {children}
      {retry && (
        <span role="alert">
          <Button onClick={retry.run} disabled={busy}>
            Retry {retry.count} failed
          </Button>
        </span>
      )}
      <IconButton label="Clear selection" disabled={busy} onClick={onClear}>
        <X size={15} />
      </IconButton>
    </div>
  );
}
