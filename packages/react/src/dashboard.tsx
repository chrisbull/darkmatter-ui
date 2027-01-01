'use client';

import type { ComponentProps, ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Button } from './controls.js';
import { Stat } from './page.js';
import { part } from './parts.js';

export type MetricCardProps = Omit<ComponentProps<'button'>, 'children' | 'type' | 'value' | 'aria-pressed'> & {
  label: ReactNode;
  value: ReactNode;
  selected: boolean;
  change?: ReactNode;
  hint?: ReactNode;
};

export function MetricCard({ label, value, selected, change, hint, className, ...props }: MetricCardProps) {
  const detail = change != null || hint != null ? (
    <>{change != null && <strong>{change}</strong>}{change != null && hint != null && ' '}{hint}</>
  ) : null;
  return (
    <Stat asChild value={value} hint={detail} className="dm-metric-card">
      <button {...props} className={className} type="button" aria-pressed={selected}>{label}</button>
    </Stat>
  );
}

export type SortDirection = 'ascending' | 'descending';
export type SortableHeaderProps = Omit<ComponentProps<'th'>, 'align' | 'scope' | 'aria-sort' | 'onClick'> & {
  direction?: SortDirection;
  onSort: (next: SortDirection) => void;
  align?: 'start' | 'end';
  disabled?: boolean;
};

export function SortableHeader({ children, direction, onSort, align = 'start', disabled, className, ...props }: SortableHeaderProps) {
  const Icon = direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ArrowUpDown;
  return (
    <th {...props} className={part('sortable-header', className)} scope="col" aria-sort={direction} data-align={align}>
      <Button variant="ghost" disabled={disabled} onClick={() => onSort(direction === 'ascending' ? 'descending' : 'ascending')}>
        <span>{children}</span>
        <Icon size={14} aria-hidden="true" />
      </Button>
    </th>
  );
}
