'use client';
import { AppSwitcher, DropdownMenu, SidebarHeader } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <SidebarHeader>
      <AppSwitcher name="Atlas">
        <DropdownMenu.Item>Settings</DropdownMenu.Item>
      </AppSwitcher>
    </SidebarHeader>
  );
}
