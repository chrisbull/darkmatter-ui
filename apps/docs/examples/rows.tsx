'use client';
import { ListRow, Rows } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <Rows aria-label="Places">
      <ListRow title="Lagoon" />
      <ListRow title="Ridge" />
    </Rows>
  );
}
