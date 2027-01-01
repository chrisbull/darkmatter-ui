import Link from 'next/link';
import {
  Container,
  KeyValueRow,
  ListRow,
  MeterRow,
  OverviewGrid,
  PageTitle,
  SectionCard,
  Stat,
  StatGroup,
} from '@darkmatter-ui/react';

export default function Overview() {
  return (
    <Container>
      <PageTitle>Overview</PageTitle>
      <StatGroup>
        {['Collections', 'Maps', 'Notes', 'Reviews'].map((label, i) => (
          <Stat key={label} value={[3, 16, 7, 2][i]} hint="This month" asChild>
            <Link href="/list">{label}</Link>
          </Stat>
        ))}
      </StatGroup>
      <OverviewGrid
        rail={
          <SectionCard title="Progress">
            <MeterRow label="Mapped" value={68} />
            <KeyValueRow label="Remaining" value={8} />
          </SectionCard>
        }
      >
        <SectionCard title="Recently updated" action={<Link href="/list">View all</Link>}>
          <ListRow meta="Field notes" time="Today" asChild>
            <Link href="/detail">Northern trail</Link>
          </ListRow>
        </SectionCard>
        <SectionCard title="Reviews">
          <KeyValueRow label="Pending" value={2} tone="warning" />
        </SectionCard>
      </OverviewGrid>
    </Container>
  );
}
