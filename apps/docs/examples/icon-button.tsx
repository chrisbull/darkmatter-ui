'use client';
import { useState } from 'react';
import { IconButton } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <IconButton
        label={active ? 'Remove favorite' : 'Add favorite'}
        aria-pressed={active}
        onClick={() => set(!active)}
      >
        <span aria-hidden>{active ? '★' : '☆'}</span>
      </IconButton>
    </>
  );
}
