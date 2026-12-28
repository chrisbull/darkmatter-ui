'use client';
import { useState } from 'react';
import { Pagination } from '@darkmatter-ui/react';
export default function Example() {
  const [count, set] = useState(1);
  return (
    <>
      <Pagination pages={4} page={count} onChange={set} />
      <output>Sheet {count}</output>
    </>
  );
}
