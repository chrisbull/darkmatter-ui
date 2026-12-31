'use client';
import { Stat, StatGroup } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <StatGroup>
      <Stat label="Maps" value={8} />
      <Stat label="Trails" value={12} />
    </StatGroup>
  );
}
