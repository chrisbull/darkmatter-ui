'use client';
import { TextDiff } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <TextDiff
      parts={[{ text: 'Old', kind: 'removed' }, { text: ' trail ' }, { text: 'New', kind: 'added' }]}
    />
  );
}
