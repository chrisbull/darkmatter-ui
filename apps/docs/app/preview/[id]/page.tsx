import { notFound } from 'next/navigation';
import FullPreview from './preview';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id !== 'workspace' && id !== 'sidebar') notFound();
  return <FullPreview id={id} />;
}
