import { Container, PageTitle, SectionCard, ThemeSwitch } from '@darkmatter-ui/react';

export default function Settings() {
  return (
    <Container>
      <PageTitle>Settings</PageTitle>
      <SectionCard
        title="Appearance"
        description="Follow the device or choose a theme."
        footer={<ThemeSwitch />}
      />
    </Container>
  );
}
