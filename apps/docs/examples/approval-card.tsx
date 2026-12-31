'use client';
import { useState } from 'react';
import { ApprovalCard, Button } from '@darkmatter-ui/react';
export default function Example() {
  const [value, set] = useState(false);
  return (
    <ApprovalCard
      title="Share map?"
      actions={<Button onClick={() => set(true)}>Approve</Button>}
      result={value ? 'Approved' : null}
    >
      Anyone with the link can read it.
    </ApprovalCard>
  );
}
