'use client';
import { useState } from 'react';
import { Field, Input } from '@darkmatter-ui/react';
export default function Example() {
  const [text, set] = useState('NW');
  return (
    <>
      <Field
        label="Site code"
        help="Use the survey code"
        error={!text.trim() ? 'Code required' : undefined}
      >
        <Input value={text} onChange={(e) => set(e.target.value)} />
      </Field>
    </>
  );
}
