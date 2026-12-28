'use client';
import { Combobox } from '@darkmatter-ui/react';
export default function Example() {
  const options = [
    { id: 'map', label: 'Maps' },
    { id: 'site', label: 'Sites' },
    { id: 'art', label: 'Artwork', disabled: true },
  ];
  return (
    <>
      <Combobox label="Destination" options={options} />
    </>
  );
}
