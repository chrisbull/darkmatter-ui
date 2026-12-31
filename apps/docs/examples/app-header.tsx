'use client';
import { Map } from 'lucide-react';
import { AppHeader, HeaderAction } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <AppHeader
      icon={<Map />}
      title="Maps"
      actions={
        <HeaderAction asChild>
          <a href="#export">Export</a>
        </HeaderAction>
      }
    />
  );
}
