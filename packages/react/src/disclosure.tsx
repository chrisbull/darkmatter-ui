'use client';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { Button } from './controls.js';
import { part } from './parts.js';
import { useValue } from './state.js';
export type PaginationProps = Omit<ComponentProps<'nav'>, 'onChange'> & {
  pages: number;
  page?: number;
  defaultPage?: number;
  onChange?: (page: number) => void;
  disabled?: boolean;
};
export function Pagination({
  pages,
  page,
  defaultPage = 1,
  onChange,
  disabled,
  className,
  ...props
}: PaginationProps) {
  const [current, set] = useValue(page, defaultPage, onChange);
  const n = Math.max(1, Math.min(current, pages));
  return (
    <nav aria-label="Pagination" {...props} className={part('cluster', className)}>
      <Button disabled={disabled || n <= 1} onClick={() => set(n - 1)}>
        Previous page
      </Button>
      <span aria-live="polite">
        {pages ? n : 0} of {pages}
      </span>
      <Button disabled={disabled || n >= pages} onClick={() => set(n + 1)}>
        Next page
      </Button>
    </nav>
  );
}
export type CollapsibleProps = ComponentProps<'div'> & {
  label: string;
  open?: boolean;
  defaultOpen?: boolean;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
};
export function Collapsible({
  label,
  open,
  defaultOpen = false,
  disabled,
  onOpenChange,
  children,
  className,
  ...props
}: CollapsibleProps) {
  const id = useId();
  const [shown, set] = useValue(open, defaultOpen, onOpenChange);
  return (
    <div {...props} className={part('disclosure', className)}>
      <Button
        variant="ghost"
        disabled={disabled}
        aria-controls={id}
        aria-expanded={shown}
        onClick={() => set(!shown)}
      >
        {label}
      </Button>
      <div hidden={!shown} id={id}>
        {children}
      </div>
    </div>
  );
}
export type AccordionProps = Omit<ComponentProps<'div'>, 'onChange' | 'defaultValue'> & {
  items: readonly { id: string; label: string; content: ReactNode; disabled?: boolean }[];
  multiple?: boolean;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (ids: readonly string[]) => void;
};
export function Accordion({
  items,
  multiple,
  value,
  defaultValue = [],
  onChange,
  className,
  ...props
}: AccordionProps) {
  const [ids, set] = useValue(value, defaultValue, onChange);
  return (
    <div {...props} className={part('accordion', className)}>
      {items.map((item) => (
        <Collapsible
          key={item.id}
          label={item.label}
          disabled={item.disabled}
          open={ids.includes(item.id)}
          onOpenChange={(on) =>
            set(on ? (multiple ? [...ids, item.id] : [item.id]) : ids.filter((id) => id !== item.id))
          }
        >
          {item.content}
        </Collapsible>
      ))}
    </div>
  );
}
