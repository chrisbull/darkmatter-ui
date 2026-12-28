'use client';
import { useState } from 'react';
import { InlineEdit } from '@darkmatter-ui/react';
export default function Example() {
  const [saved, set] = useState('Delta');
  return (
    <>
      <InlineEdit
        label="Map name"
        defaultValue="Delta"
        onSave={async (text) => {
          if (!text.trim()) throw new Error('Name required');
          set(text);
        }}
      />
      <output>Saved: {saved}</output>
    </>
  );
}
