'use client';
import { Button, ThemeSwitch, WorkspaceDialog } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <WorkspaceDialog title="Preferences" trigger={<Button>Open options</Button>}>
      <ThemeSwitch />
    </WorkspaceDialog>
  );
}
