'use client';

import * as Primitive from '@radix-ui/react-tooltip';
import type { ComponentProps } from 'react';
import { part } from './parts.js';
import { usePortalHost } from './theme.js';

export const Trigger = Primitive.Trigger;
export function Root(props: ComponentProps<typeof Primitive.Root>) {
  return <Primitive.Provider delayDuration={350}><Primitive.Root {...props} /></Primitive.Provider>;
}
export function Content({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  const host = usePortalHost();
  if (host === null) return null;
  return (
    <Primitive.Portal container={host} forceMount={props.forceMount}>
      <Primitive.Content sideOffset={6} collisionPadding={8} {...props} className={part('tooltip', className)} />
    </Primitive.Portal>
  );
}
