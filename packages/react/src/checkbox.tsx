'use client';

import * as Primitive from '@radix-ui/react-checkbox';
import { Check, Minus } from 'lucide-react';
import type { ComponentProps } from 'react';
import { part } from './parts.js';

export type CheckboxProps = Omit<ComponentProps<typeof Primitive.Root>, 'children' | 'asChild'>;
export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <Primitive.Root {...props} className={part('checkbox', className)}>
      <Primitive.Indicator>
        <Check size={12} strokeWidth={3} aria-hidden="true" />
        <Minus size={12} strokeWidth={3} aria-hidden="true" />
      </Primitive.Indicator>
    </Primitive.Root>
  );
}
