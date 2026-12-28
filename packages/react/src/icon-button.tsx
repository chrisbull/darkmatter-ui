'use client';

import { useState } from 'react';
import { Button, type ButtonProps } from './controls.js';
import * as Tooltip from './tooltip.js';

export type IconButtonProps = ButtonProps & { label: string; tooltip?: boolean };

export function IconButton({ label, tooltip = true, className, variant = 'ghost', ...props }: IconButtonProps) {
  const [open, setOpen] = useState(false);
  if (!label.trim()) throw new Error('IconButton needs a non-empty label.');
  const button = <Button {...props} variant={variant} aria-label={label} className={`dm-icon ${className ?? ''}`} />;
  if (!tooltip) return button;
  return (
    <Tooltip.Root open={open} onOpenChange={setOpen}>
      {/* A dialog can focus and blur its opener in one commit, before Radix sees open. */}
      <Tooltip.Trigger asChild onBlur={() => setOpen(false)}>{button}</Tooltip.Trigger>
      {open && <Tooltip.Content side="bottom">{label}</Tooltip.Content>}
    </Tooltip.Root>
  );
}
