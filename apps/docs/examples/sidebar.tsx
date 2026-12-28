'use client';
import { ThemeProvider } from '@darkmatter-ui/react';
import { useState } from 'react';
import { useSidebarSize } from '@darkmatter-ui/react';
import { Map as MapIcon, Layers } from 'lucide-react';
import { Sidebar } from '../../../registry/blocks/sidebar';
import { Button, Input } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <ThemeProvider className="dm-ui">
      <Demo />
    </ThemeProvider>
  );
}
function Demo() {
  const size = useSidebarSize();
  const [drawer, show] = useState(false);
  const [current, choose] = useState('Maps');
  const [space, change] = useState('North');
  const [query, filter] = useState('');
  return (
    <>
      <div className="dmx-root" style={{ height: 'min(400px, 100dvh)' }}>
        <Sidebar
          size={size}
          drawer={drawer}
          onDrawerChange={show}
          items={[
            { id: 'Maps', label: 'Maps', icon: MapIcon },
            { id: 'Layers', label: 'Layers', icon: Layers },
          ]}
          current={current}
          onNavigate={choose}
          spaces={[
            { id: 'North', name: 'North' },
            { id: 'South', name: 'South' },
          ]}
          space={space}
          onSpaceChange={change}
          onSearch={() => {
            filter('');
            choose('Search');
          }}
        />
        <div style={{ padding: '16px 16px 16px 52px', minWidth: 0 }}>
          <output>
            {space} · {current}
          </output>
          {current === 'Search' && (
            <Input aria-label="Find collection" onChange={(e) => filter(e.target.value)} />
          )}{' '}
          {current === 'Search' &&
            ['Maps', 'Layers']
              .filter((x) => x.toLowerCase().includes(query.toLowerCase()))
              .map((x) => (
                <Button key={x} onClick={() => choose(x)}>
                  {x}
                </Button>
              ))}
        </div>
      </div>
    </>
  );
}
