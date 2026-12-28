'use client';
import { useState } from 'react';
import { ContextMenu } from '@darkmatter-ui/react';
export default function Example() {
  const [count, set] = useState(1);
  return (
    <>
      <ContextMenu
        items={[
          { label: 'Move north', onSelect: () => set(count + 1) },
          { label: 'Move south', onSelect: () => set(count - 1) },
        ]}
      >
        Marker · {count}°
      </ContextMenu>
    </>
  );
}
