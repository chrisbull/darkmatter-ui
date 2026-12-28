'use client';
import { RadioGroup } from '@darkmatter-ui/react';
export default function Example() {
  const options = [
    { id: 'map', label: 'Maps' },
    { id: 'site', label: 'Sites' },
    { id: 'art', label: 'Artwork', disabled: true },
  ];
  return (
    <>
      <RadioGroup label="Destination" options={options} defaultValue="map" />
    </>
  );
}
