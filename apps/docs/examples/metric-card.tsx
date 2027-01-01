'use client';
import { useState } from 'react';
import { MetricCard, StatGroup, TimeSeriesChart } from '@darkmatter-ui/react';

export default function Example() {
  const metrics = [
    { label: 'Trips', value: '124', change: '+8%', readings: [14, 18, 12, 17, 22, 16, 25] },
    { label: 'Distance', value: '618 mi', change: '−3%', readings: [80, 66, 94, 121, 83, 98, 76] },
  ];
  const [selected, choose] = useState(0);
  const current = metrics[selected];
  return (
    <div style={{ display: 'grid', gap: 20, width: '100%' }}>
      <StatGroup role="group" aria-label="Chart metric">
        {metrics.map(({ label, value, change }, i) => (
          <MetricCard key={label} label={label} value={value} change={change} hint="vs last week"
            selected={selected === i} onClick={() => choose(i)} />
        ))}
      </StatGroup>
      <TimeSeriesChart label={current.label}
        points={current.readings.map((value, i) => ({ label: `Jun ${i + 1}`, value }))}
        formatValue={n => selected === 1 ? `${n} mi` : String(n)} />
    </div>
  );
}
