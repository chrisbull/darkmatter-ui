'use client';
import { useState } from 'react';
import { ColorSwatchPicker } from '@darkmatter-ui/react';
export default function Example() {
  const [color, set] = useState('Iris');
  return (
    <ColorSwatchPicker
      label="Marker"
      colors={[
        { name: 'Lagoon', color: '#147f80' },
        { name: 'Iris', color: '#6558ca' },
      ]}
      value={color}
      onChange={set}
    />
  );
}
