'use client';
import { ThemeProvider } from '@darkmatter-ui/react';
import { useRef, useState } from 'react';
import { Button } from '@darkmatter-ui/react';
import { RecordComposer } from '../../../registry/blocks/record-composer';

import type { Draft, Status } from '../../../registry/blocks/record-fields';

const statuses: Status[] = [
  { id: 'planned', label: 'Planned', tone: 'neutral' },
  { id: 'done', label: 'Complete', tone: 'success', symbol: 'check' },
];

export default function ComposerExample() {
  return (
    <ThemeProvider className="dm-ui">
      <Demo />
    </ThemeProvider>
  );
}
function Demo() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>();
  const [created, setCreated] = useState<Draft>();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={trigger} onClick={() => setOpen(true)}>
        Compose record
      </Button>{' '}
      <output aria-label="Last record">{draft ? 'Draft kept' : created?.title}</output>
      {open && (
        <RecordComposer
          initial={draft ?? { title: '', statusId: 'planned' }}
          statuses={statuses}
          options={{ assignee: ['RA', 'TW'], project: ['Terrain viewer'], milestone: ['First preview'] }}
          onSave={setCreated}
          onSaveDraft={setDraft}
          onClearDraft={() => setDraft(undefined)}
          onClose={() => setOpen(false)}
          restoreFocus={() => trigger.current?.focus()}
        />
      )}
    </>
  );
}
