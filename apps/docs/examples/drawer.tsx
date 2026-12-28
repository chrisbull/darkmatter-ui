'use client';
import { Drawer, Label, Switch } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Drawer title="Options" description="Map overlays">
        <Label>
          <Switch /> Labels
        </Label>
      </Drawer>
    </>
  );
}
