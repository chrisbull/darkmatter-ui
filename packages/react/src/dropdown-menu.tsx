'use client';

import * as Primitive from '@radix-ui/react-dropdown-menu';
import type { ComponentProps } from 'react';
import { part } from './parts.js';
import { usePortalHost } from './theme.js';

export const Root = Primitive.Root;
export const Trigger = Primitive.Trigger;
export const Group = Primitive.Group;
export function Content({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  const host = usePortalHost();
  if (host === null) return null;
  return (
    <Primitive.Portal container={host} forceMount={props.forceMount}>
      <Primitive.Content align="start" sideOffset={5} collisionPadding={8} {...props} className={part('menu', className)} />
    </Primitive.Portal>
  );
}
export function Label({ className, ...props }: ComponentProps<typeof Primitive.Label>) {
  return <Primitive.Label {...props} className={part('menu-label', className)} />;
}
export function Item({ className, ...props }: ComponentProps<typeof Primitive.Item>) {
  return <Primitive.Item {...props} className={part('menu-item', className)} />;
}
export function Separator({ className, ...props }: ComponentProps<typeof Primitive.Separator>) {
  return <Primitive.Separator {...props} className={part('separator', className)} />;
}
