'use client';
import { ToggleGroup } from '@darkmatter-ui/react';
export default function Example() {
  const options = [
    { id: 'map', label: 'Maps' },
    { id: 'site', label: 'Sites' },
    { id: 'art', label: 'Artwork', disabled: true },
  ];
  return (
    <>
      <ToggleGroup multiple label="Layers" options={options} defaultValue={['map']} />
    </>
  );
}
