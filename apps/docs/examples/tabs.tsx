'use client';
import { Tabs } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Tabs.Root defaultValue="notes">
        <Tabs.List aria-label="Map details">
          <Tabs.Trigger value="notes">Notes</Tabs.Trigger>
          <Tabs.Trigger value="history">History</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="notes">Check the shoreline.</Tabs.Content>
        <Tabs.Content value="history">Updated yesterday.</Tabs.Content>
      </Tabs.Root>
    </>
  );
}
