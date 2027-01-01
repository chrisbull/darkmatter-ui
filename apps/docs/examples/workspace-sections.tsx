'use client';
import { WorkspaceSections } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <WorkspaceSections
      items={[
        { id: 'routes', label: 'Routes', content: 'North trail' },
        { id: 'maps', label: 'Maps', content: 'Coast' },
      ]}
    />
  );
}
