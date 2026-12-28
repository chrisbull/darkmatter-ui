'use client';
import { ThemeProvider } from '@darkmatter-ui/react';
import { useState } from 'react';
import { IssueBoard } from '../../../registry/blocks/issue-board';
export default function Example() {
  return (
    <ThemeProvider className="dm-ui">
      <Demo />
    </ThemeProvider>
  );
}
function Demo() {
  const [issues, set] = useState([
    { id: 'MAP-1', title: 'Label ferry', statusId: 'next' },
    { id: 'MAP-2', title: 'Check scale', statusId: 'done' },
  ]);
  const [selected, select] = useState<string[]>([]);
  const [title, open] = useState('Open a map');
  return (
    <>
      <IssueBoard
        issues={issues}
        statuses={[
          { id: 'next', label: 'Next', tone: 'neutral' },
          { id: 'done', label: 'Done', tone: 'success' },
        ]}
        selected={selected}
        onSelection={select}
        onOpen={(issue) => open(issue.title)}
        display={{ ids: true, labels: true, people: true }}
        onStatus={(ids: string[], statusId: string) =>
          set((rows) => rows.map((row) => (ids.includes(row.id) ? { ...row, statusId } : row)))
        }
      />
      <output>
        {selected.length} selected · {title}
      </output>
    </>
  );
}
