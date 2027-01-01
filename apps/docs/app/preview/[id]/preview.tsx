'use client';
import { useEffect, useState } from 'react';
import type { Theme } from '@darkmatter-ui/react';
import { Workspace } from '../../../../../registry/blocks/workspace';
import { useAppearance } from '../../appearance';
import AppShell from '../../../examples/app-shell';
import AppSidebar from '../../../examples/app-sidebar';
import AppStarter from '../../../examples/app-starter';
import Sidebar from '../../../examples/sidebar';
import './preview.css';

// Observe only our own embedding document. The frame can load before or after
// the preference is restored and changing it must not reset demo state.
export default function FullPreview({ id }: { id: string }) {
  const appearance = useAppearance();
  const [embedded, setEmbedded] = useState<Theme>();
  useEffect(() => {
    const shell = window.frameElement?.closest<HTMLElement>('.guide');
    if (!shell) return;
    function sync() {
      const value = shell?.dataset.dmTheme;
      setEmbedded(value === 'light' || value === 'dark' ? value : 'system');
    }
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(shell, { attributes: true, attributeFilter: ['data-dm-theme'] });
    return () => observer.disconnect();
  }, []);
  const theme = embedded ?? appearance.theme;
  function change(next: Theme) {
    const frame = window.frameElement;
    if (frame) frame.dispatchEvent(new CustomEvent('preview-theme', { detail: next, bubbles: true }));
    else appearance.onThemeChange(next);
  }
  const Demo= id==='app-shell'?AppShell:id==='app-sidebar'?AppSidebar:id==='app-starter'?AppStarter:Sidebar;
  return id === 'workspace' ? (
    <Workspace theme={theme} onThemeChange={change} />
  ) : (
    <div className="sidebar-preview" style={{ colorScheme: theme === 'system' ? undefined : theme }}>
      <Demo />
    </div>
  );
}
