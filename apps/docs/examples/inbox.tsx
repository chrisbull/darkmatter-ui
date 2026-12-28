'use client';
import { ThemeProvider } from '@darkmatter-ui/react';
import { useState } from 'react';
import { Inbox, type Message } from '../../../registry/blocks/inbox';
export default function Example() {
  return (
    <ThemeProvider className="dm-ui">
      <Demo />
    </ThemeProvider>
  );
}
function Demo() {
  const [mail, set] = useState<Message[]>([
    {
      id: 'trail',
      sender: 'Kai Lee',
      timestamp: '10:24',
      unread: true,
      subject: 'Trail approved',
      body: 'The northern path is open for fieldwork.',
    },
    {
      id: 'map',
      sender: 'River Tan',
      timestamp: 'Yesterday',
      subject: 'Map revised',
      body: 'The new map includes ferry crossings.',
    },
  ]);
  return (
    <div style={{ display: 'flex', height: 300 }}>
      <Inbox
        messages={mail}
        onRead={(id) => set((rows) => rows.map((row) => (row.id === id ? { ...row, unread: false } : row)))}
        onArchive={(id) => set((rows) => rows.filter((row) => row.id !== id))}
      />
    </div>
  );
}
