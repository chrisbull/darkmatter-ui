'use client';
import { useState } from 'react';
import { NavSearch } from '@darkmatter-ui/react';
export default function Example() {
  const [value, set] = useState(false);
  return (
    <>
      <NavSearch items={[{ id: 'map', label: 'Maps', run: () => set(true) }]} />
      {value && <output>Maps</output>}
    </>
  );
}
