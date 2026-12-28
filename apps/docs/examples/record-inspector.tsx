'use client';
import { ThemeProvider } from '@darkmatter-ui/react';
import { useRef, useState } from 'react';
import { Button } from '@darkmatter-ui/react';

import { RecordInspector } from '../../../registry/blocks/record-inspector';
import type { Issue, Status } from '../../../registry/blocks/record-fields';

const statuses: Status[] = [
  { id: 'planned', label: 'Planned', tone: 'neutral' },
  { id: 'done', label: 'Complete', tone: 'success', symbol: 'check' },
];

export default function InspectorExample() {
  return (
    <ThemeProvider className="dm-ui">
      <Demo />
    </ThemeProvider>
  );
}
function Demo() {
  const [open, setOpen] = useState(false);
  const [issue, setIssue] = useState<Issue>({
    id: 'MAP-4',
    title: 'Layer budget',
    statusId: 'planned',
    description: 'Check the preview size.',
    activity: [{ id: 'a', actor: 'Alex', action: 'reviewed', target: 'MAP-4', time: 'Today' }],
  });
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={trigger} onClick={() => setOpen(true)}>
        Inspect record
      </Button>
      {open && (
        <RecordInspector
          issue={issue}
          actions={{ statuses, onStatus: (_, statusId) => setIssue({ ...issue, statusId }) }}
          close={() => setOpen(false)}
          restoreFocus={() => trigger.current?.focus()}
          renderChart={() => <span>Two tiles remaining</span>}
          onLoadMore={
            issue.activity?.length === 1
              ? () =>
                  setIssue({
                    ...issue,
                    activity: [
                      ...(issue.activity ?? []),
                      { id: 'b', actor: 'Kai', action: 'opened', target: issue.id, time: 'Yesterday' },
                    ],
                  })
              : undefined
          }
        />
      )}
    </>
  );
}
