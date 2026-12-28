'use client';
import { useState } from 'react';
import { Button, ThemeProvider } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <ThemeProvider theme={active ? 'dark' : 'light'} style={{ padding: 16 }}>
        <Button onClick={() => set(!active)}>Use {active ? 'light' : 'dark'} palette</Button>
      </ThemeProvider>
    </>
  );
}
