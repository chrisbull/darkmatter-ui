import Link from 'next/link';
import { Container, KeyValueRow, PageTitle, SectionCard } from '@darkmatter-ui/react';

export default async function Details({ searchParams }: { searchParams: Promise<{ map?: string }> }) {
  const { map } = await searchParams;
  return (
    <Container>
      <PageTitle>{map ?? 'Northern trail'}</PageTitle>
      <SectionCard title="Map details" action={<Link href="/list">All maps</Link>}>
        <KeyValueRow label="Format" value="Vector" />
        <KeyValueRow label="Edition" value="Spring" />
      </SectionCard>
    </Container>
  );
}
