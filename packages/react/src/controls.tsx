import type { ComponentProps } from 'react';
import { part } from './parts.js';

export type ButtonProps = ComponentProps<'button'> & {
  variant?: 'default' | 'primary' | 'ghost' | 'danger';
};
export function Button({ className, variant = 'default', type = 'button', ...props }: ButtonProps) {
  return <button {...props} type={type} data-variant={variant} className={part('button', className)} />;
}

export type InputProps = ComponentProps<'input'>;
export function Input({ className, ...props }: InputProps) {
  return <input {...props} className={part('input', className)} />;
}

export type BadgeProps = ComponentProps<'span'> & {
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'accent';
};
export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return <span {...props} data-tone={tone} className={part('badge', className)} />;
}

export type KbdProps = ComponentProps<'kbd'>;
export function Kbd({ className, ...props }: KbdProps) {
  return <kbd {...props} className={part('kbd', className)} />;
}

export type SkeletonProps = Omit<ComponentProps<'span'>, 'children'>;
export function Skeleton({ className, ...props }: SkeletonProps) {
  return <span {...props} aria-hidden="true" className={part('skeleton', className)} />;
}
