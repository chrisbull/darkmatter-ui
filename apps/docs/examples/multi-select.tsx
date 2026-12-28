'use client';
import { MultiSelect } from '@darkmatter-ui/react';
export default function Example() {
  const options = [
    { id: 'map', label: 'Maps' },
    { id: 'site', label: 'Sites' },
    { id: 'art', label: 'Artwork', disabled: true },
  ];
  return (
    <>
      <MultiSelect
        label="Tags"
        options={options}
        defaultValue={['site']}
        onCreate={async (label) => ({ id: label.toLowerCase(), label })}
      />
    </>
  );
}
