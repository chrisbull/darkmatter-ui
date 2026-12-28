'use client';
import { IconPicker } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <IconPicker
        label="Marker"
        icons={[
          { id: 'camp', label: 'Camp', group: 'Trail', icon: '△' },
          { id: 'stop', label: 'Stop', group: 'Trail', icon: '□' },
        ]}
      />
    </>
  );
}
