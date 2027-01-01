'use client';
import { TimeSeriesChart } from '@darkmatter-ui/react';

export default function Example() {
  const trips = [14, 22, 19, 24, 29, 25, 34, 31, 23, 29, 28, 37, 35, 42];
  const previous = [10, 16, 18, 13, 17, 22, 19, null, 26, 21, 17, 28, 26, 32];
  return (
    <TimeSeriesChart
      label="Daily trips"
      comparisonLabel="Previous 14 days"
      points={trips.map((value, i) => ({
        label: `Jun ${i + 15}`, value,
        comparison: { label: `Jun ${i + 1}`, value: previous[i] },
      }))}
    />
  );
}
