'use client';
import { StatusBar, StatusChip } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <StatusBar>
      <StatusChip tone="success">Online</StatusChip>
      <StatusChip tone="danger" asChild>
        <a href="#sync">Sync failed</a>
      </StatusChip>
    </StatusBar>
  );
}
