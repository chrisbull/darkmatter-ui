'use client';
import { ListRow, Rows, SectionCard } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <SectionCard title="Maps" count={2}>
      <Rows>
        <ListRow title="Northern trail" />
        <ListRow title="River bend" />
      </Rows>
    </SectionCard>
  );
}
