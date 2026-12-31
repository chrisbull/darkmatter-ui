'use client';
import { PageTitle, Stat, StatGroup } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <PageTitle>Overview</PageTitle>
      <StatGroup>
        <Stat label="Maps" value={16} />
        <Stat label="Notes" value={7} />
      </StatGroup>
    </>
  );
}
