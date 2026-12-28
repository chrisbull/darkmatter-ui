'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  Button,
  Dialog,
  Input,
  Kbd,
  useCommandSearch,
  useCommandSelection,
  type CommandSearch,
} from '@darkmatter-ui/react';
import { ArrowUpRight, CornerDownLeft, FileText, Search, Zap } from 'lucide-react';
import './blocks.css';

export type Command = {
  id: string;
  label: string;
  kind: 'Issue' | 'Page' | 'Action';
  hint?: string;
  run: () => void;
};
type Props = {
  commands: readonly Command[];
  search?: CommandSearch<Command>;
  count?: number;
  initialQuery?: string;
};
function Results({
  commands,
  search,
  initialQuery = '',
  execute,
  expand,
}: Props & { execute: (item: Command) => void; expand?: (query: string) => void }) {
  const [query, setQuery] = useState(initialQuery);
  const [kind, setKind] = useState('All');
  const id = useId();
  const remote = useCommandSearch(query, search);
  const matches = [...commands, ...remote.rows].filter(
    (item, i, all) =>
      (kind === 'All' || item.kind === kind) &&
      (i >= commands.length ||
        `${item.label} ${item.hint ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())) &&
      all.findIndex((x) => x.id === item.id) === i,
  );
  const { selected, setIndex, onKeyDown } = useCommandSelection(matches, execute);
  const active = selected < 0 ? undefined : `${id}-${selected}`;
  useEffect(() => {
    if (active) document.getElementById(active)?.scrollIntoView({ block: 'nearest' });
  }, [active]);
  return (
    <>
      <div className="dmx-line dmx-query">
        <Search size={17} />
        <Input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-label="Search commands and issues"
          aria-controls={id}
          aria-activedescendant={active}
          placeholder="Find issues, pages or actions…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
        />
        {expand && <Kbd>Esc</Kbd>}
      </div>
      {!expand && (
        <div className="dmx-line dmx-types">
          {['All', 'Issue', 'Page', 'Action'].map((type) => (
            <Button
              key={type}
              aria-pressed={kind === type}
              variant="ghost"
              onClick={() => {
                setKind(type);
                setIndex(0);
              }}
            >
              {type}
            </Button>
          ))}
        </div>
      )}
      <div className="dmx-results" role="listbox" aria-label="Results" id={id}>
        {matches.map((item, i) => {
          const Icon = item.kind === 'Page' ? ArrowUpRight : item.kind === 'Action' ? Zap : FileText;
          return (
            <div
              role="option"
              aria-selected={i === selected}
              id={`${id}-${i}`}
              key={item.id}
              onPointerMove={(e) => {
                if (e.pointerType === 'mouse') setIndex(i);
              }}
              onClick={() => execute(item)}
            >
              <Icon size={15} />
              <span>{item.label}</span>
              <small>{item.hint ?? item.kind}</small>
              {i === selected && <CornerDownLeft size={14} />}
            </div>
          );
        })}
      </div>
      <div role="status" className="dmx-search-state">
        {remote.pending ? (
          'Searching…'
        ) : remote.error ? (
          <>
            Search failed. <Button onClick={remote.retry}>Retry</Button>
          </>
        ) : !matches.length ? (
          'No matches'
        ) : (
          <span className="dmx-sr">{matches.length} results</span>
        )}
      </div>
      {expand && (
        <Button className="dmx-expand" variant="ghost" onClick={() => expand(query)}>
          View all results <ArrowUpRight size={14} />
        </Button>
      )}
    </>
  );
}
export function SearchResults(props: Props) {
  return (
    <section className="dmx-search dm-ui" aria-label="Search">
      <Results {...props} execute={(item) => item.run()} />
    </section>
  );
}
export function CommandMenu({
  open,
  onOpenChange,
  onExpand,
  restoreFocus,
  ...props
}: Props & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExpand: (query: string) => void;
  restoreFocus: () => void;
}) {
  const pending = useRef<(() => void) | undefined>(undefined);
  // Radix returns focus asynchronously. The owning selection or workspace
  // can disappear between choosing a command and the close callback.
  useLayoutEffect(() => () => {
    pending.current = undefined;
  }, []);
  function close(run: () => void) {
    pending.current = run;
    onOpenChange(false);
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content
        className="dmx-palette"
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const run = pending.current;
          pending.current = undefined;
          restoreFocus();
          run?.();
        }}
      >
        <Dialog.Title className={props.count ? 'dmx-count' : 'dmx-sr'}>
          {props.count ? `${props.count} selected` : 'Commands'}
        </Dialog.Title>
        {open && (
          <Results
            {...props}
            execute={(item) => close(item.run)}
            expand={(query) => close(() => onExpand(query))}
          />
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
