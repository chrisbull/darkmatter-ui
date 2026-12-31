import { Children, type ReactNode, type ComponentProps } from 'react';
import { part } from './parts.js';

import { cell } from './cell.js';
type Box = Omit<ComponentProps<'div'>, 'title' | 'slot'>;
type Cell = Box & { asChild?: boolean };
export function PageTitle({
  children,
  description,
  actions,
  crumbs,
  className,
  ...props
}: ComponentProps<'h1'> & { description?: ReactNode; actions?: ReactNode; crumbs?: ReactNode }) {
  const title = (
    <h1 {...props} className={part('page-title', className)}>
      {children}
    </h1>
  );
  return description || actions || crumbs ? (
    <header className={part('page-heading')}>
      <div>
        {crumbs}
        {title}
        {description && <div>{description}</div>}
      </div>
      {actions}
    </header>
  ) : (
    title
  );
}
export function StatGroup({ className, ...props }: Box) {
  return <div {...props} className={part('stat-group', className)} />;
}
export function Stat({
  label,
  value,
  hint,
  selected,
  className,
  ...props
}: Cell & { label?: ReactNode; value: ReactNode; hint?: ReactNode; selected?: boolean }) {
  return cell(
    { ...props, className: part('stat', className), 'aria-current': selected || undefined },
    (text) => (
      <>
        <span className="dm-stat-label">{label ?? text}</span>
        <span className="dm-stat-value">{value}</span>
        {hint != null && <span className="dm-stat-hint">{hint}</span>}
      </>
    ),
  );
}
export function SectionCard({
  title,
  count,
  description,
  action,
  footer,
  children,
  className,
  ...props
}: Box & {
  title: ReactNode;
  count?: ReactNode;
  action?: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section {...props} className={part('section-card', className)}>
      <header>
        <div>
          <h2>
            {title}
            {count != null && <span>{count}</span>}
          </h2>
          {description}
        </div>
        {action}
      </header>
      {children}
      {footer && <footer>{footer}</footer>}
    </section>
  );
}
export function SectionLabel({ className, action, children, ...props }: Box & { action?: ReactNode }) {
  return (
    <div {...props} className={part('section-label', className)}>
      <h3>{children}</h3>
      {action}
    </div>
  );
}
export function Rows({ className, children, ...props }: ComponentProps<'ul'>) {
  return (
    <ul {...props} className={part('rows', className)}>
      {Children.map(children, (child) => child != null && <li>{child}</li>)}
    </ul>
  );
}
export function ListRow({
  slot,
  title,
  meta,
  time,
  after,
  className,
  ...props
}: Cell & { slot?: ReactNode; title?: ReactNode; meta?: ReactNode; time?: ReactNode; after?: ReactNode }) {
  return (
    <div className="dm-list-item">
      {cell({ ...props, className: part('list-row', className) }, (label) => (
        <>
          {slot != null && <span className="dm-row-slot">{slot}</span>}
          <span className="dm-row-text">
            <span className="dm-row-title">{title ?? label}</span>
            {meta != null && <span className="dm-row-meta">{meta}</span>}
          </span>
          {time != null && <span className="dm-row-time">{time}</span>}
        </>
      ))}
      {after}
    </div>
  );
}
type Pair = Cell & { label?: ReactNode; value: ReactNode; tone?: 'warning' };
export function KeyValueRow({ label, value, tone, className, ...props }: Pair) {
  return cell(
    { ...props, className: part('key-value-row', className), 'data-tone': tone } as Cell,
    (text) => (
      <>
        <span>{label ?? text}</span>
        <strong>{value}</strong>
      </>
    ),
  );
}
export function MeterRow({
  value,
  max = 100,
  label,
  className,
  ...props
}: Omit<Pair, 'value' | 'tone'> & { value: number; max?: number }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return cell({ ...props, className: part('meter-row', className) }, (text) => (
    <>
      <span>{label ?? text}</span>
      <span aria-hidden className="dm-meter-track">
        <span style={{ width: percent + '%' }} />
      </span>
      <strong>{value}</strong>
    </>
  ));
}
export function OverviewGrid({ children, rail, className, ...props }: Box & { rail?: ReactNode }) {
  return (
    <div {...props} className={part('overview-grid', className)}>
      <div className="dm-overview-main">{children}</div>
      {rail && <aside className="dm-overview-rail">{rail}</aside>}
    </div>
  );
}
