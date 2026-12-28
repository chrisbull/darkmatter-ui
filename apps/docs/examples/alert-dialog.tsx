'use client';
import { useState } from 'react';
import { AlertDialog, Button } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      {active ? (
        <Button onClick={() => set(false)}>Restore draft</Button>
      ) : (
        <AlertDialog
          title="Delete draft?"
          description="The unsaved route will be removed."
          confirmLabel="Delete"
          onConfirm={() => set(true)}
        />
      )}
    </>
  );
}
