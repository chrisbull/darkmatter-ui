'use client';
import {
  AppShell,
  AppSidebar,
  SidebarGroup,
  SidebarItem,
  AppHeader,
  Container,
  ThemeProvider,
  PageTitle,
} from '@darkmatter-ui/react';
export default function Example() {
  const sidebar = (
    <AppSidebar storageKey="example:sidebar">
      <SidebarGroup label="Places">
        <SidebarItem dot="var(--dm-success)" asChild>
          <a href="#coast">Coast</a>
        </SidebarItem>
        <SidebarItem dot="var(--dm-warning)" asChild>
          <a href="#hills">Hills</a>
        </SidebarItem>
      </SidebarGroup>
    </AppSidebar>
  );
  return (
    <ThemeProvider>
      <AppShell sidebar={sidebar} header={<AppHeader title="Overview" />}>
        <Container>
          <PageTitle>Places</PageTitle>
          <div id="coast">Coast</div>
          <div id="hills">Hills</div>
        </Container>
      </AppShell>
    </ThemeProvider>
  );
}
