'use client';
import { useState } from 'react';
import { Button, SplitPane, usePaneResize } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  const [width, commit] = useState(160);
  const sample = usePaneResize(width, { min: 96, max: 220, initial: 160 }, commit);
  return (
    <>
      <Button onClick={() => set(!active)}>Switch pane</Button>
      <div style={{ height: 120, display: 'flex', width: '100%' }}>
        <SplitPane
          label="List width"
          active={active ? 'second' : 'first'}
          first={<strong>Routes</strong>}
          second={<p>Delta trail · 6 km</p>}
        />
      </div>
      <div style={{ display: 'flex', height: 44, width: '100%', alignItems: 'center' }}>
        <span style={{ width: sample.width }}>Custom · {sample.width}px</span>
        <div {...sample.divider} aria-label="Custom pane width" className="dm-divider" />
      </div>
    </>
  );
}
