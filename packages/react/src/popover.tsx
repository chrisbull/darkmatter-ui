'use client';

import * as Primitive from '@radix-ui/react-popover';
import type { ComponentProps } from 'react';
import { part } from './parts.js';
import { usePortalHost } from './theme.js';

export const Root = Primitive.Root;
export const Trigger = Primitive.Trigger;
export const Close = Primitive.Close;
export const Anchor = Primitive.Anchor;
export const Title = Primitive.Title;
export const Description = Primitive.Description;
export function Content({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  const host = usePortalHost();
  if (host === null) return null;
  return (
    <Primitive.Portal container={host} forceMount={props.forceMount}>
      <Primitive.Content sideOffset={6} collisionPadding={8} {...props} className={part('popover', className)} />
    </Primitive.Portal>
  );
}
