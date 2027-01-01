'use client';
import { Map } from 'lucide-react';
import { SidebarItem } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <SidebarItem icon={<Map size={14} />} count={105} asChild>
      <a href="#maps">Maps</a>
    </SidebarItem>
  );
}
