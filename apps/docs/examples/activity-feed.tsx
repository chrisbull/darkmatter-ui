'use client';
import { useState } from 'react';
import { ActivityFeed } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <ActivityFeed
        events={[
          { id: '2', actor: 'Kai', action: 'edited', target: 'Bay', time: 'Today' },
          { id: '1', actor: 'Rey', action: 'added', target: 'Bay', time: 'Yesterday' },
        ].slice(0, active ? 2 : 1)}
        onLoadMore={active ? undefined : () => set(true)}
      />
    </>
  );
}
