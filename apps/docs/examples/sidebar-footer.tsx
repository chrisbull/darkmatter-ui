'use client';
import { Settings } from 'lucide-react';
import { SidebarFooter, SidebarItem, ThemeToggle } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <SidebarFooter>
      <SidebarItem asChild>
        <a href="#account">Account</a>
      </SidebarItem>
      <SidebarItem icon={<Settings />} asChild>
        <a href="#settings">Settings</a>
      </SidebarItem>
      <ThemeToggle />
    </SidebarFooter>
  );
}
