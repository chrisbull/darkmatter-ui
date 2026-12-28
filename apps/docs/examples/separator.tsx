'use client';
import { Label, Separator, Switch } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <div
      className="dm-ui"
      style={{ display: 'grid', gap: 'calc(3 * var(--dm-space))', width: 'min(100%, 260px)' }}
    >
      <Label>
        <Switch /> Roads
      </Label>
      <Separator />
      <Label>
        <Switch /> Points of interest
      </Label>
    </div>
  );
}
