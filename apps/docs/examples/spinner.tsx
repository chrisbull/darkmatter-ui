'use client';
import { useState } from 'react';
import { Button, Spinner } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      {active ? <output>Paused</output> : <Spinner aria-label="Rendering map" />}
      <Button onClick={() => set(!active)}>{active ? 'Resume' : 'Pause'}</Button>
    </>
  );
}
