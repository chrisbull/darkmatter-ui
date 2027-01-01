import { useState } from 'react';
import * as UI from '@darkmatter-ui/react';
const choices = [
  { id: 'list', label: 'List' },
  { id: 'board', label: 'Board' },
];
function Preferences() {
  const [note, setNote] = useState('');
  return (
    <UI.Card style={{ display: 'grid', gap: 12 }}>
      <UI.Typography as="h2" size="title">
        Preferences
      </UI.Typography>
      <UI.Breadcrumb>
        <UI.Link href="#home">Home</UI.Link> / Settings
      </UI.Breadcrumb>
      <UI.ButtonGroup label="Actions">
        <UI.Toggle>Pin</UI.Toggle>
        <UI.ToggleGroup label="View" options={choices} defaultValue={['list']} />
      </UI.ButtonGroup>
      <UI.Field label="Note" help="Short summary" error={!note ? 'Required' : undefined}>
        <UI.Textarea value={note} onChange={(e) => setNote(e.target.value)} />
      </UI.Field>
      <UI.InputGroup leading={<span>USD</span>} trailing="per seat">
        <UI.NumberInput aria-label="Rate" min={0} max={4} step={2} defaultValue={2} />
      </UI.InputGroup>
      <UI.Label>
        Code
        <UI.InputOTP />
      </UI.Label>
      <UI.RadioGroup
        label="Digest"
        options={[
          { id: 'w', label: 'Weekly' },
          { id: 'd', label: 'Daily' },
        ]}
        defaultValue="w"
      />
      <UI.Label>
        Team
        <UI.Select>
          <option>Green</option>
          <option value="blue">Blue</option>
        </UI.Select>
      </UI.Label>
      <UI.Label>
        <UI.Switch />
        Notify
      </UI.Label>
      <UI.Slider label="Volume" step={5} defaultValue={10} />
      <ControlDetails />
      <UI.Separator />
      <UI.ScrollArea role="region" aria-label="Totals pane">
        <UI.Table>
          <caption>Totals</caption>
          <thead>
            <tr>
              <th>Seats</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>12</td>
            </tr>
          </tbody>
        </UI.Table>
      </UI.ScrollArea>
      <UI.Pagination pages={2} />
      <UI.Alert>Offline</UI.Alert>
      <UI.Empty>No changes</UI.Empty>
      <UI.ButtonGroup label="Sync">
        <UI.Spinner />
        <UI.Progress aria-label="Sync" value={60} />
      </UI.ButtonGroup>
      {/* Keep the next stacked theme on the same pixel grid for raster checks. */}
      <UI.Container className="sample-page" style={{ lineHeight: '20px' }}>Page content</UI.Container>
      <UI.AspectRatio ratio={2} style={{ width: 100, background: 'var(--dm-hover)' }}>
        Preview
      </UI.AspectRatio>
      <UI.Collapsible label="About">Local only</UI.Collapsible>
      <UI.Accordion
        items={[
          { id: 'a', label: 'One', content: 'First' },
          { id: 'b', label: 'Two', content: 'Second' },
        ]}
      />
    </UI.Card>
  );
}
function ControlDetails() {
  const [query, setQuery] = useState('Maps');
  const [busy, setBusy] = useState(false);
  const [zone, setZone] = useState('Northern survey boundary and coastal research station');
  const plus = <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg>;
  return (
    <>
      <UI.InputGroup
        role="group" aria-label="Search maps"
        leading={<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>}
        trailing={<UI.IconButton label="Clear maps" tooltip={false} disabled={!query} onClick={() => setQuery('')}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M4 4l8 8M4 12l8-8" /></svg>
        </UI.IconButton>}
      >
        <UI.Input aria-label="Map name" value={query} onChange={event => setQuery(event.target.value)} />
      </UI.InputGroup>
      {zone && <UI.FilterChip field="Area" operator="is" value={zone}
        onEdit={() => setZone('Bay')} onRemove={() => setZone('')} />}
      <UI.ButtonGroup label="Map updates">
        <UI.Button aria-busy={busy} onClick={() => setBusy(!busy)}>
          {busy ? <UI.Spinner aria-label="Adding" /> : plus}<span>Add map</span>
        </UI.Button>
        <UI.Button disabled>{plus}<span>Import</span></UI.Button>
        <UI.Badge tone="success">Ready</UI.Badge>
      </UI.ButtonGroup>
    </>
  );
}
function Dashboard({ theme }: { theme: 'light' | 'dark' }) {
  const [short, select] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [direction, sort] = useState<UI.SortDirection>();
  const points: UI.TimeSeriesPoint[] = [
    { label: 'Mon', value: -2, comparison: { label: 'Mar 2', value: 100 } },
    { label: 'Tue', value: null, comparison: { label: 'Mar 3', value: 20 } },
    { label: 'Wed', value: 0, comparison: { label: 'Mar 4', value: null } },
  ];
  return (
    <UI.ThemeProvider theme={theme} role="region" aria-label={theme === 'light' ? 'Dashboard day' : 'Dashboard night'} style={{ padding: 12, minWidth: 0 }}>
      <UI.StatGroup role="group" aria-label="Period">
        <UI.MetricCard label="Week" value="−2" selected={!short} onClick={() => select(false)} />
        <UI.MetricCard label="Monday" value="−2" selected={short} onClick={() => select(true)} />
      </UI.StatGroup>
      <UI.MetricCard label="Forecast" value="Pending" selected={false} disabled />
      <UI.Button onClick={() => setEmpty(!empty)}>{empty ? 'Restore readings' : 'Clear readings'}</UI.Button>
      <UI.TimeSeriesChart label="Change" points={empty ? [] : short ? points.slice(0, 1) : points}
        comparisonLabel={short ? 'Previous interval, same reporting window in the preceding quarter' : 'Previous'}
        formatValue={n => `${n} km`} />
      <UI.Table aria-label="Routes">
        <thead><tr>
          <UI.SortableHeader direction={direction} onSort={sort}>Region</UI.SortableHeader>
          <UI.SortableHeader align="end" disabled onSort={sort}>Rank</UI.SortableHeader>
        </tr></thead>
        <tbody><tr><td>West</td><td>1</td></tr></tbody>
      </UI.Table>
    </UI.ThemeProvider>
  );
}
function Sample() {
  return (
    <>
      <div style={{ display: 'grid', gap: 12, minWidth: 0 }}>
        <Panels />
        <Dates />
        <Pickers />
        <Preferences />
      </div>
    </>
  );
}
export function Examples() {
  return (
    <main style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,320px),1fr))' }}>
      {(['light', 'dark'] as const).map((theme) => (
        <UI.ThemeProvider
          key={theme}
          theme={theme}
          role="region"
          aria-label={theme === 'light' ? 'Light' : 'Dark'}
          style={{ minWidth: 0, padding: 12 }}
        >
          <Sample />
        </UI.ThemeProvider>
      ))}
      <section aria-label="Standalone" style={{ minWidth: 0, padding: 12 }}>
        <Sample />
      </section>
      <UI.ThemeProvider theme="light" role="region" aria-label="Updates">
        <ChangingChoices />
      </UI.ThemeProvider>
      <Dashboard theme="light" />
      <Dashboard theme="dark" />
    </main>
  );
}
function Pickers() {
  const [color, setColor] = useState('Violet');
  const [create, retry] = useState(0);
  const [save, again] = useState(0);
  const options = [
    { id: 'a', label: 'Alex' },
    { id: 'b', label: 'Rae', disabled: true },
  ];
  return (
    <UI.Card style={{ display: 'grid', gap: 12 }}>
      <UI.Typography as="h2" size="title">
        Project
      </UI.Typography>
      <UI.Combobox label="Owner" options={options} />
      <UI.MultiSelect
        label="Labels"
        options={options}
        onCreate={async (label) => {
          retry((n) => n + 1);
          if (!create) {
            throw Error();
          }
          await new Promise((resolve) => setTimeout(resolve, 400));
          return { id: label, label };
        }}
      />
      <UI.InlineEdit
        label="title"
        defaultValue="Roadmap"
        onSave={async () => {
          again((n) => n + 1);
          if (!save) {
            throw Error();
          }
          await new Promise((resolve) => setTimeout(resolve, 400));
        }}
      />
      {create > 0 && <small>{create} create attempts</small>}
      {save > 0 && <small>{save} save attempts</small>}
      <UI.IconPicker
        label="icon"
        icons={[
          { id: 'a', group: 'Marks', icon: '☆', label: 'Star' },
          { id: 'b', group: 'Marks', icon: '◇', label: 'Diamond' },
        ]}
        swatches={{
          label: 'Color',
          colors: [
            { name: 'Violet', color: 'var(--dm-accent)' },
            { name: 'Green', color: 'var(--dm-success)' },
          ],
          value: color,
          onChange: setColor,
        }}
      />
    </UI.Card>
  );
}
function Dates() {
  return (
    <UI.Card style={{ display: 'grid', gap: 8 }}>
      <UI.Typography as="h2" size="title">
        Schedule
      </UI.Typography>
      <UI.DatePicker label="Due date" defaultValue="2026-03-07" isDisabled={(day) => day === '2026-03-08'} />
      <UI.DateRangePicker
        label="Window"
        initialDay="2026-03-07"
        presets={[{ label: 'Weekend', range: { start: '2026-03-07', end: '2026-03-08' } }]}
      />
      <UI.Calendar label="Review" initialDay="2026-03-07" />
    </UI.Card>
  );
}
function Panels() {
  const [message, set] = useState('');
  const [open, show] = useState(false);
  return (
    <UI.Card>
      <UI.ButtonGroup label="Tools">
        <UI.ContextMenu
          items={[
            { label: 'Rename', onSelect: () => set('Renamed') },
            { label: 'Share', disabled: true, onSelect: () => {} },
          ]}
        >
          Actions for draft
        </UI.ContextMenu>
        {message}
        <UI.HoverCard label="Access" details="Visible to editors">
          Project info
        </UI.HoverCard>
        <UI.Dialog.Root>
          <UI.Dialog.Trigger asChild>
            <UI.Button>Inspect</UI.Button>
          </UI.Dialog.Trigger>
          <UI.Dialog.Content>
            <UI.Dialog.Title>Inspect</UI.Dialog.Title>
            <UI.Dialog.Description>Draft properties</UI.Dialog.Description>
            <DraftFields />
          </UI.Dialog.Content>
        </UI.Dialog.Root>
        <UI.Sheet title="Details" description="Draft information">
          <DraftFields />
          <UI.Drawer title="More" description="Draft actions">
            <DraftFields />
            <UI.AlertDialog
              title="Delete"
              description="Remove this draft?"
              confirmLabel="Remove"
              onConfirm={() => set('Removed')}
            />
          </UI.Drawer>
        </UI.Sheet>
        <UI.Button onClick={() => show(true)}>Notify me</UI.Button>
      </UI.ButtonGroup>
      <UI.Toast duration={1000} open={open} onOpenChange={show}>
        Saved
      </UI.Toast>
    </UI.Card>
  );
}
function DraftFields() {
  return (
    <>
      <UI.Combobox label="Reviewer" options={[{ id: 'a', label: 'Alex' }]} />
      <UI.InlineEdit label="draft" defaultValue="Initial" onSave={() => {}} />
    </>
  );
}
function ChangingChoices() {
  const [ids, set] = useState<readonly string[]>(['a']);
  const [mode, update] = useState('initial');
  const [result, emit] = useState('');
  const [finish, hold] = useState<(() => void) | null>(null);
  const options = [
    { id: 'a', label: 'Alex' },
    { id: 'b', label: 'Blue' },
    { id: 'c', label: 'Blush' },
  ];
  return (
    <UI.Card
      onKeyDown={(e) => {
        if (e.key === 'F2') update('short');
        if (e.key === 'F4') update('empty');
      }}
    >
      {mode !== 'gone' && (
        <UI.MultiSelect
          label="Colors"
          value={ids}
          disabled={mode === 'locked'}
          options={mode === 'empty' ? [] : mode === 'short' ? options.slice(0, 2) : options}
          onChange={(next) => {
            set(next);
            emit(`${mode}: ${next.join('/')}`);
          }}
          onCreate={(label) => new Promise((resolve) => hold(() => () => resolve({ id: 'm', label })))}
        />
      )}
      <UI.Button
        onClick={() => {
          set(['a', 'b']);
          update('changed');
        }}
      >
        Add blue
      </UI.Button>
      <UI.Button onClick={() => update('locked')}>Lock choices</UI.Button>
      <UI.Button onClick={() => update('gone')}>Unmount choices</UI.Button>
      <UI.Button
        disabled={!finish}
        onClick={() => {
          finish?.();
          hold(null);
        }}
      >
        Finish creation
      </UI.Button>
      <output aria-label="Change result">{result || 'Nothing emitted'}</output>
    </UI.Card>
  );
}
