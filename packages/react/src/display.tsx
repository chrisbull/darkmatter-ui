import type { ComponentProps } from 'react';
import { part } from './parts.js';
export function Link({ className, ...props }: ComponentProps<'a'>) {
  return <a {...props} className={part('link', className)} />;
}
export function Breadcrumb({ className, ...props }: ComponentProps<'nav'>) {
  return <nav aria-label="Breadcrumb" {...props} className={part('cluster', className)} />;
}
export function Container({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={part('container', className)} />;
}
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={part('card', className)} />;
}
export function ScrollArea({ className, ...props }: ComponentProps<'div'>) {
  return <div tabIndex={0} {...props} className={part('scroll', className)} />;
}
export function Separator({ className, ...props }: ComponentProps<'hr'>) {
  return <hr {...props} className={part('rule', className)} />;
}
export function AspectRatio({
  ratio = 16 / 9,
  style,
  className,
  ...props
}: ComponentProps<'div'> & { ratio?: number }) {
  return <div {...props} style={{ aspectRatio: ratio, ...style }} className={part('ratio', className)} />;
}
export function Table({ className, ...props }: ComponentProps<'table'>) {
  return <table {...props} className={part('table', className)} />;
}
export function Typography({
  as: Tag = 'p',
  size = 'body',
  className,
  ...props
}: ComponentProps<'p'> & {
  as: 'p' | 'span' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  size?: 'caption' | 'body' | 'title';
}) {
  return <Tag {...props} data-size={size} className={part('type', className)} />;
}
export function Alert({ className, ...props }: ComponentProps<'div'>) {
  return <div role="alert" {...props} className={part('alert', className)} />;
}
export function Empty({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={part('empty', className)} />;
}
export function Spinner({ className, ...props }: ComponentProps<'span'>) {
  return <span role="status" aria-label="Loading" {...props} className={part('spinner', className)} />;
}
export function Progress({ className, ...props }: ComponentProps<'progress'>) {
  return <progress max={100} {...props} className={part('progress', className)} />;
}
