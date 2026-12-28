'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePaneResize } from './sidebar.js';

type Props = {
  first: ReactNode;
  second: ReactNode;
  label: string;
  active?: 'first' | 'second';
  minFirst?: number;
  minSecond?: number;
  initialWidth?: number;
};
export function SplitPane({
  first,
  second,
  label,
  active = 'first',
  minFirst = 240,
  minSecond = 280,
  initialWidth = 320,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(minFirst + minSecond);
  const [width, setWidth] = useState(initialWidth);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);
  const resize = usePaneResize(
    width,
    { min: minFirst, max: Math.max(minFirst, available - minSecond), initial: initialWidth },
    setWidth,
  );
  return (
    <div
      className="dm-split dm-ui"
      ref={root}
      data-single={available < minFirst + minSecond || undefined}
      data-active={active}
    >
      <div style={{ width: resize.width }}>{first}</div>
      <div {...resize.divider} className="dm-divider" aria-label={label} />
      <div>{second}</div>
    </div>
  );
}
