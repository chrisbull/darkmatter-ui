'use client';
import { useState, useRef, useLayoutEffect } from 'react';
import { Button, SelectionBar, usePageSelection, useBulkActions } from '@darkmatter-ui/react';
const eligible = ['map', 'notes', 'scale'];
export default function Example() {
  const [ids, set] = useState(eligible);
  const page = usePageSelection('atlas', eligible, ids, set);
  const bulk = useBulkActions('atlas', eligible, page.selected, set, [
    {
      id: 'archive',
      label: 'Archive',
      // Simulate a partial response. Only the last file needs a retry.
      run: (files) => ({ failedIds: files.length > 1 ? files.slice(-1) : [] }),
    },
  ]);
  const stage = useRef<HTMLDivElement>(null);
  const previous = useRef(page.selected.length);
  useLayoutEffect(() => {
    if (previous.current !== page.selected.length) stage.current?.querySelector('button')?.focus();
    previous.current = page.selected.length;
  }, [page.selected.length]);
  return (
    <div ref={stage}>
      {page.selected.length ? (
        <SelectionBar
          count={page.selected.length}
          onClear={() => page.select([])}
          busy={bulk.busy}
          retry={bulk.retry}
        >
          {!bulk.retry && <Button onClick={() => bulk.run('archive')}>Archive</Button>}
        </SelectionBar>
      ) : (
        <Button onClick={() => page.select(eligible)}>Select again</Button>
      )}
    </div>
  );
}
