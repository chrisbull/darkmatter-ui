'use client';
import { useState } from 'react';
import { NavigationTabs } from '@darkmatter-ui/react';
export default function Example() {
  const [value, set] = useState('map');
  return (
    <NavigationTabs
      label="View"
      value={value}
      onChange={set}
      items={[
        { id: 'map', label: 'Map' },
        { id: 'list', label: 'List' },
      ]}
    />
  );
}
