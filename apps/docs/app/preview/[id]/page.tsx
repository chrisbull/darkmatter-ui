import { notFound } from 'next/navigation';
import FullPreview from './preview';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!['workspace', 'sidebar', 'app-shell', 'app-sidebar', 'app-starter'].includes(id)) notFound();
  return <FullPreview id={id} />;
}
