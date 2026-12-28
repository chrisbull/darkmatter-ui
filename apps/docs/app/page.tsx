'use client';
import { Workspace } from '../../../registry/blocks/workspace';
import { useAppearance } from './appearance';

export default function Page() {
  const appearance = useAppearance();
  return <Workspace storageKey="docs:navigation" docsHref="/docs" {...appearance} />;
}
