'use client';
import { useState } from 'react';
import { SubmitButton } from '@darkmatter-ui/react';
export default function Example() {
  const [value, set] = useState(false);
  return (
    <form
      action={async () => {
        set(true);
      }}
    >
      <SubmitButton pendingLabel="Saving…">{value ? 'Saved' : 'Save'}</SubmitButton>
    </form>
  );
}
