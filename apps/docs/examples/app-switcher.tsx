'use client';
import { Map } from 'lucide-react';
import { AppSwitcher, DropdownMenu, SidebarHeader } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <SidebarHeader>
      <AppSwitcher name="Atlas" mark={<Map size={14} />}>
        <DropdownMenu.Item>Settings</DropdownMenu.Item>
      </AppSwitcher>
    </SidebarHeader>
  );
}
