'use client';
import { KeyValueRow, SectionCard } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <SectionCard title="Reviews" count={2} action={<a href="#all">View all</a>}>
      <KeyValueRow label="Due" value={1} />
    </SectionCard>
  );
}
