'use client';
import { Stat } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <Stat value={24} hint="This week" asChild>
      <a href="#routes">Routes</a>
    </Stat>
  );
}
