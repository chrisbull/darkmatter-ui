import { Children, type ReactNode } from 'react';
import { part } from './parts.js';
import { Badge, Skeleton } from './controls.js';
import { Spinner } from './display.js';
import { SectionCard } from './page.js';

export function Gauge({ value, label }: { value: number; label: string }) {
  const score = Math.max(0, Math.min(value, 100));
  return (
    <span
      className={part('gauge')}
      role="meter"
      aria-label={label}
      aria-valuenow={score}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg aria-hidden viewBox="0 0 44 24" fill="none" strokeWidth="4">
        <path stroke="var(--dm-line)" d="M2 22a20 20 0 0 1 40 0" />
        <path
          stroke="currentColor"
          d="M2 22a20 20 0 0 1 40 0"
          pathLength="100"
          strokeDasharray={score + ' 100'}
        />
      </svg>
      <b>{score}</b>
    </span>
  );
}
export function IconStack({ children }: { children: ReactNode }) {
  return (
    <span className={part('icon-stack')} aria-hidden>
      {Children.map(children, (icon) => (
        <span>{icon}</span>
      ))}
    </span>
  );
}
export function PageSkeleton({
  label = 'Loading',
  rows = 3,
  columns = 3,
  variant = 'rows',
}: {
  label?: string;
  rows?: number;
  columns?: number;
  variant?: 'header' | 'lines' | 'rows' | 'card' | 'stats' | 'table' | 'photo' | 'buttons' | 'facts';
}) {
  const count = ['header', 'stats', 'buttons', 'photo'].includes(variant) ? 1 : rows;
  const cells = ['stats', 'table', 'buttons'].includes(variant) ? columns : variant === 'facts' ? 2 : 1;
  return (
    <div role="status" aria-label={label} className={part('page-skeleton')} data-variant={variant}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          {variant === 'rows' && <Skeleton className="dm-bone-mark" />}
          {Array.from({ length: cells }, (_, j) => (
            <Skeleton key={j} />
          ))}
        </div>
      ))}
    </div>
  );
}
export function LoadingLine({ label = 'Loading' }: { label?: string }) {
  return <progress className={part('loading-line')} aria-label={label} />;
}
export function SaveStatus({ state }: { state: 'saving' | 'saved' | 'error' }) {
  return (
    <span role="status" className={part('save-status')}>
      {state === 'saving' && <Spinner />}
      {{ saving: 'Saving…', saved: 'Saved', error: 'Could not save' }[state]}
    </span>
  );
}
export function ApprovalCard({
  title,
  children,
  actions,
  dismiss,
  result,
}: {
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  dismiss?: ReactNode;
  result?: ReactNode;
}) {
  return (
    <SectionCard
      className="dm-approval"
      title={title}
      action={dismiss}
      footer={result ? <Badge tone="success">{result}</Badge> : actions}
    >
      <div>{children}</div>
    </SectionCard>
  );
}
type Step = {
  id: string;
  label: ReactNode;
  meta?: ReactNode;
  details?: ReactNode;
  status: 'running' | 'done' | 'failed' | 'stopped';
};
export function TaskRows({ items }: { items: readonly Step[] }) {
  return (
    <ul className={part('task-rows')}>
      {items.map((item) => (
        <li key={item.id}>
          <div>
            {item.status === 'running' && <Spinner />}
            {item.label}
            <small>{item.meta}</small>
            <Badge
              tone={item.status === 'failed' ? 'danger' : item.status === 'done' ? 'success' : 'neutral'}
            >
              {item.status}
            </Badge>
          </div>
          {item.details && (
            <details>
              <summary>Details</summary>
              {item.details}
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}
export function ThinkingSteps({
  label = 'Thinking…',
  items = [],
}: {
  label?: string;
  items?: readonly Step[];
}) {
  const active = !items.length || items.some((step) => step.status === 'running');
  const title = (
    <span className={part('thinking')} data-active={active}>
      {label}
    </span>
  );
  return items.length ? (
    <details key={String(active)} open={active}>
      <summary>{title}</summary>
      <TaskRows items={items} />
    </details>
  ) : (
    <span role="status">{title}</span>
  );
}
export function TypingBubble({
  label = 'Writing a reply',
  reaction,
  dotsOnly,
}: {
  label?: string;
  reaction?: ReactNode;
  dotsOnly?: boolean;
}) {
  return (
    <span className={part('typing')} role="status" aria-label={label} data-plain={dotsOnly}>
      {reaction ?? (
        <>
          <i />
          <i />
          <i />
        </>
      )}
    </span>
  );
}
export function TextDiff({
  parts,
}: {
  parts: readonly { text: string; kind?: 'added' | 'removed' | 'flagged' }[];
}) {
  return (
    <span className={part('text-diff')}>
      {parts.map(({ text, kind }, i) => {
        const Tag =
          kind === 'added' ? 'ins' : kind === 'removed' ? 'del' : kind === 'flagged' ? 'mark' : 'span';
        return <Tag key={i}>{text}</Tag>;
      })}
    </span>
  );
}
