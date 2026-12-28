'use client';
import { useState } from 'react';
import { Slider } from '@darkmatter-ui/react';
export default function Example() {
  const [opacity, set] = useState(65);
  return (
    <>
      <Slider label="Opacity" step={5} value={opacity} onChange={(e) => set(e.target.valueAsNumber)} />
      <output>{opacity}%</output>
    </>
  );
}
