import Link from 'next/link';
import { Container, ListRow, PageTitle, Rows, SectionCard } from '@darkmatter-ui/react';

export default function Collection() {
  return (
    <Container>
      <PageTitle>Collection</PageTitle>
      <SectionCard title="Maps" count={2}>
        <Rows>
          {['Northern trail', 'River bend'].map((title) => (
            <ListRow key={title} meta="Field notes" asChild>
              <Link href={'/detail?map=' + encodeURIComponent(title)}>{title}</Link>
            </ListRow>
          ))}
        </Rows>
      </SectionCard>
    </Container>
  );
}
