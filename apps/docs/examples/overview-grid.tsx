'use client';
import { OverviewGrid, SectionCard } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <OverviewGrid rail={<SectionCard title="Totals" />}>
      <SectionCard title="Routes" />
    </OverviewGrid>
  );
}
