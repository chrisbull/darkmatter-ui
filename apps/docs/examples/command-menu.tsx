'use client';
import { ThemeProvider } from '@darkmatter-ui/react';
import { useState, useRef } from 'react';
import { CommandMenu } from '../../../registry/blocks/command-menu';
import { Button, Input, useCommandSearch, useCommandSelection } from '@darkmatter-ui/react';
async function search(query: string, signal: AbortSignal) {
  signal.throwIfAborted();
  return ['North', 'South', 'West', 'East'].filter((name) =>
    name.toLowerCase().includes(query.toLowerCase()),
  );
}
function Results({ initial, choose }: { initial: string; choose: (name: string) => void }) {
  const [query, setQuery] = useState(initial);
  const { rows, pending } = useCommandSearch(query, search);
  const { selected, onKeyDown, setIndex } = useCommandSelection(rows, choose);
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'calc(2 * var(--dm-space))',
        minWidth: 0,
      }}
    >
      <Input
        aria-label="Find direction"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIndex(0);
        }}
        onKeyDown={onKeyDown}
      />
      <output>
        {pending ? 'Searching…' : query ? (rows[selected] ?? 'No results') : 'Type a direction'}
      </output>
      {rows.map((row, i) => (
        <Button key={row} variant={selected === i ? 'primary' : 'default'} onClick={() => choose(row)}>
          {row}
        </Button>
      ))}
    </div>
  );
}
export default function Example() {
  return (
    <ThemeProvider className="dm-ui">
      <Demo />
    </ThemeProvider>
  );
}
function Demo() {
  const [expanded, expand] = useState<string>();
  const [open, show] = useState(false);
  const [result, set] = useState('West');
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={trigger} onClick={() => show(true)}>
        Find action
      </Button>
      <CommandMenu
        open={open}
        onOpenChange={show}
        commands={['North', 'South'].map((label) => ({
          id: label,
          label: 'Face ' + label,
          kind: 'Action',
          run: () => set(label),
        }))}
        restoreFocus={() => trigger.current?.focus()}
        onExpand={(query) => {
          show(false);
          expand(query);
        }}
      />
      <output aria-label="Selected direction">{result}</output>
      {expanded !== undefined && (
        <Results
          key={expanded}
          initial={expanded}
          choose={(name) => {
            set(name);
            expand(undefined);
            trigger.current?.focus();
          }}
        />
      )}
    </>
  );
}
