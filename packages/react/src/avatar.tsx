'use client';

import * as Primitive from '@radix-ui/react-avatar';
import type { ComponentProps } from 'react';
import { part } from './parts.js';

export function Root({ className, ...props }: ComponentProps<typeof Primitive.Root>) {
  return <Primitive.Root {...props} className={part('avatar', className)} />;
}
export function Image({ className, ...props }: ComponentProps<typeof Primitive.Image> & { alt: string }) {
  return <Primitive.Image {...props} className={part('avatar-image', className)} />;
}
export const Fallback = Primitive.Fallback;
