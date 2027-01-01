'use client';

import { useId, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { Button } from './controls.js';
import { Table } from './display.js';
import { Toggle } from './forms.js';
import { part } from './parts.js';

type Reading = { label: string; value: number | null };
export type TimeSeriesPoint = Reading & { comparison?: Reading };
export type TimeSeriesChartProps = Omit<ComponentProps<'figure'>, 'children'> & {
  label: string;
  points: readonly TimeSeriesPoint[];
  comparisonLabel?: string;
  formatValue?: (value: number) => string;
};

function known(value: number | null | undefined): value is number {
  return Number.isFinite(value);
}

// Keep positions independent of missing samples and comparison visibility.
function scale(points: readonly TimeSeriesPoint[]) {
  let min = 0;
  let max = 0;
  for (const point of points) {
    for (const value of [point.value, point.comparison?.value]) {
      if (!known(value)) continue;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  if (max === min) max = 1;
  // Normalize first: subtracting two finite numbers of opposite sign can overflow.
  const unit = Math.max(-min, max);
  const range = max / unit - min / unit;
  return {
    min, max,
    x: (i: number) => points.length === 1 ? 50 : i / (points.length - 1) * 100,
    y: (value: number) => (max / unit - value / unit) / range * 100,
  };
}

type Axis = ReturnType<typeof scale>;

function Line({ values, axis, cursor, comparison }: {
  values: (number | null | undefined)[];
  axis: Axis;
  cursor: number | null;
  comparison?: boolean;
}) {
  let path = '';
  const dots = [];
  for (const [i, value] of values.entries()) {
    if (!known(value)) continue;
    const x = axis.x(i);
    const y = axis.y(value);
    const isolated = !known(values[i - 1]) && !known(values[i + 1]);
    if (!isolated) path += `${known(values[i - 1]) ? 'L' : 'M'}${x} ${y}`;
    // HTML markers stay circular even when the SVG aspect ratio changes.
    if (isolated || cursor === i) {
      dots.push(<span key={i} className="dm-series-dot" style={{ left: `${x}%`, top: `${y}%` }} />);
    }
  }
  return (
    <div className="dm-series-line" data-comparison={comparison || undefined} aria-hidden="true">
      {path && <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d={path} vectorEffect="non-scaling-stroke" />
      </svg>}
      {dots}
    </div>
  );
}

// Use the widest gap between the active marks. If the text is too tall,
// put it below the periods without changing the dimensions of the plot.
function placeTip(tip: HTMLElement, plot: HTMLElement, axis: Axis, point: TimeSeriesPoint, paired: boolean) {
  const positions = [point.value, paired ? point.comparison?.value : null]
    .filter(known).map(axis.y).sort((a, b) => a - b);
  const first = positions[0] ?? 100;
  const last = positions[1] ?? first;
  const gap = Math.max(first, last - first, 100 - last);
  function place() {
    const height = plot.clientHeight;
    // Leave 8px of space on each side for the marker and its ring.
    const below = tip.offsetHeight + 16 > gap * height / 100;
    tip.toggleAttribute('data-below', below);
    const center = (first + last) / 2;
    const top = gap === first ? 8 : gap === 100 - last ? height - tip.offsetHeight - 8
      : height * center / 100 - tip.offsetHeight / 2;
    tip.style.top = below ? '' : `${top}px`;
  }
  place();
  const observer = new ResizeObserver(place);
  observer.observe(plot);
  observer.observe(tip);
  return () => observer.disconnect();
}

function Plot({ label, points, comparisonLabel, paired, format }: {
  label: string;
  points: readonly TimeSeriesPoint[];
  comparisonLabel: string;
  paired: boolean;
  format: (value?: number | null) => string;
}) {
  const plot = useRef<HTMLDivElement>(null);
  const [index, inspect] = useState<number | null>(null);
  const help = useId();
  const last = points.length - 1;
  const cursor = index === null ? null : Math.min(index, last);
  const active = points[cursor ?? last];
  const axis = scale(points);
  const middle = axis.max / 2 + axis.min / 2;
  const ticks = [format(axis.max), format(middle), format(axis.min)];
  const describe = (name: string, reading?: Reading) =>
    `${name}${reading ? `, ${reading.label}` : ''}: ${format(reading?.value)}`;

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const current = cursor ?? last;
    switch (event.key) {
      case 'Home': inspect(0); break;
      case 'End': inspect(last); break;
      case 'ArrowLeft': case 'ArrowDown': inspect(Math.max(0, current - 1)); break;
      case 'ArrowRight': case 'ArrowUp': inspect(Math.min(last, current + 1)); break;
      case 'Escape': inspect(null); break;
      default: return;
    }
    event.preventDefault();
  }

  function pointAt(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    if (width) inspect(Math.min(last, Math.max(0, Math.round((event.clientX - left) / width * last))));
  }

  return (
    <div className="dm-series-grid">
      <span className="dm-visually-hidden" id={help}>Use the arrow keys to inspect readings, Home or End to jump, and Escape to dismiss.</span>
      <div className="dm-series-scale" aria-hidden="true">
        <span>{ticks[0]}</span>
        {ticks[1] !== ticks[0] && ticks[1] !== ticks[2] && <span>{ticks[1]}</span>}
        <span>{ticks[2]}</span>
      </div>
      <div ref={plot} className="dm-series-plot" role="slider" tabIndex={0} aria-label={label}
        aria-describedby={help} aria-valuemin={1} aria-valuemax={points.length} aria-valuenow={(cursor ?? last) + 1}
        aria-valuetext={describe(label, active) + (paired ? `; ${describe(comparisonLabel, active.comparison)}` : '')}
        onKeyDown={move} onFocus={() => inspect(current => current ?? last)} onBlur={() => inspect(null)}
        onPointerDown={pointAt} onPointerMove={pointAt} onPointerLeave={e => { if (e.pointerType !== 'touch') inspect(null); }}>
        {axis.min < 0 && axis.max > 0 && <span className="dm-series-zero" style={{ top: `${axis.y(0)}%` }} />}
        {paired && <Line values={points.map(p => p.comparison?.value)} axis={axis} cursor={cursor} comparison />}
        <Line values={points.map(p => p.value)} axis={axis} cursor={cursor} />
        {cursor !== null && <span className="dm-series-cursor" style={{ left: `${axis.x(cursor)}%` }} />}
      </div>
      <div className="dm-series-periods" aria-hidden="true">
        <span>{points[0].label}</span>
        {last > 1 && last % 2 === 0 && <span>{points[last / 2].label}</span>}
        {last > 0 && <span>{points[last].label}</span>}
      </div>
      {cursor !== null && (
        <div className="dm-series-tip" aria-hidden="true"
          ref={tip => {
            if (!tip || !plot.current) return;
            return placeTip(tip, plot.current, axis, active, paired);
          }}
          style={{ left: `${axis.x(cursor)}%`, transform: `translateX(-${axis.x(cursor)}%)` }}>
          <strong>{describe(label, active)}</strong>
          {paired && <span>{describe(comparisonLabel, active.comparison)}</span>}
        </div>
      )}
    </div>
  );
}

export function TimeSeriesChart({
  label, points, comparisonLabel = 'Previous', formatValue = String, className, ...props
}: TimeSeriesChartProps) {
  const [table, showTable] = useState(false);
  const [compare, setCompare] = useState(true);
  const hasComparison = points.some(point => point.comparison != null);
  const paired = hasComparison && compare;
  const hasValues = points.some(p => known(p.value) || (paired && known(p.comparison?.value)));
  const format = (n?: number | null) => known(n) ? formatValue(n) : 'Unavailable';

  return (
    <figure {...props} className={part('time-series', className)}>
      <figcaption>
        <strong><span className="dm-series-key" />{label}</strong>
        {hasComparison && (
          <Toggle pressed={compare} onPressedChange={setCompare}>
            <span className="dm-series-key" data-comparison="true" />{comparisonLabel}
          </Toggle>
        )}
        {points.length > 0 && (
          <Button onClick={() => showTable(!table)}>{table ? 'View chart' : 'View table'}</Button>
        )}
      </figcaption>
      {table && points.length > 0 ? (
        <Table aria-label={label}>
          <thead><tr>
            <th scope="col">Period</th><th scope="col">{label}</th>
            {paired && <th scope="col">{comparisonLabel}</th>}
          </tr></thead>
          <tbody>{points.map((p, i) => (
            <tr key={i}>
              <th scope="row">{p.label}</th><td>{format(p.value)}</td>
              {paired && <td>{p.comparison && <span>{p.comparison.label} </span>}{format(p.comparison?.value)}</td>}
            </tr>
          ))}</tbody>
        </Table>
      ) : !hasValues ? <div className="dm-series-empty">No readings</div> : (
        <Plot label={label} points={points} comparisonLabel={comparisonLabel} paired={paired} format={format} />
      )}
    </figure>
  );
}
