'use client';

import * as Primitive from '@radix-ui/react-tabs';
import type { ComponentProps } from 'react';
import { part } from './parts.js';

export const Root = Primitive.Root;
export function List({ className, ...props }: ComponentProps<typeof Primitive.List>) {
  return <Primitive.List {...props} className={part('tabs', className)} />;
}
export function Trigger({ className, ...props }: ComponentProps<typeof Primitive.Trigger>) {
  return <Primitive.Trigger {...props} className={part('tab', className)} />;
}
export function Content({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  return <Primitive.Content {...props} className={part('tabpanel', className)} />;
}
