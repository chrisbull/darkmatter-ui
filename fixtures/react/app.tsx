import { useRef, useState } from 'react';
import {
  ActivityFeed, ColorSwatchPicker, FileDropzone, Avatar, Badge, Button, Checkbox, Dialog, DropdownMenu, IconButton, Input, Kbd,
  Popover, Skeleton, Tabs, ThemeProvider, Tooltip, type Theme,
} from '@darkmatter-ui/react';

// @ts-expect-error Icon-only actions must have a name.
const _unnamed = <IconButton>+</IconButton>;

function Workspace({ theme, name }: { theme: Theme; name: string }) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const shortcutInvoker = useRef<HTMLElement | null>(null);
  return (
    <ThemeProvider theme={theme} className="workspace" role="region" aria-label={name}
      style={{ '--dm-radius': name === 'North' ? '5px' : '7px' }}
      onKeyDown={event => {
        if (!open && event.ctrlKey && event.key === '/' && !event.nativeEvent.isComposing &&
          !event.defaultPrevented && event.target instanceof HTMLElement &&
          !event.target.closest('input,textarea,[contenteditable]')) {
          event.preventDefault();
          shortcutInvoker.current = event.target;
          setOpen(true);
        }
      }}>
      <header>
        <Avatar.Root><Avatar.Image src="data:," alt={name} /><Avatar.Fallback>{name[0]}</Avatar.Fallback></Avatar.Root>
        <strong>{name}</strong><Badge tone="success">Active</Badge>
        <IconButton label="Edit name" onClick={() => field.current?.focus()}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 10 11 2 14 5 6 13 2 14Z M9 4 12 7" /></svg>
        </IconButton>
      </header>
      <Tabs.Root defaultValue="profile">
        <Tabs.List aria-label="Settings">
          <Tabs.Trigger value="profile">Profile</Tabs.Trigger>
          <Tabs.Trigger value="team" disabled>Team</Tabs.Trigger>
          <Tabs.Trigger value="history">History</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="profile">
          <label>Display name<Input ref={field} defaultValue={`${name} Studio`} aria-invalid="false" /></label>
          <label>Alias<Input defaultValue="studio" aria-invalid="true" aria-describedby={`${name}-error`} /></label>
          <span id={`${name}-error`} className="error">This alias is taken.</span>
          <label className="check"><Checkbox defaultChecked="indeterminate" />Send weekly updates</label>
          <div className="line"><Skeleton style={{ width: '32%' }} /><Skeleton style={{ width: '19%' }} /></div>
        </Tabs.Content>
        <Tabs.Content value="history">No changes yet.</Tabs.Content>
      </Tabs.Root>
      <footer>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild><Button>Actions</Button></DropdownMenu.Trigger>
          <DropdownMenu.Content aria-label="Actions">
            <DropdownMenu.Item disabled>Archive</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setPinned(!pinned)}>{pinned ? 'Unpin' : 'Pin'} workspace</DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
        <Tooltip.Root>
          <Tooltip.Trigger asChild><Button variant="ghost">Help</Button></Tooltip.Trigger>
          <Tooltip.Content>Ask an administrator</Tooltip.Content>
        </Tooltip.Root>
        <Button disabled variant="primary">Save</Button>
      </footer>
      <Dialog.Root modal={false} open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild><Button className="review">Review <Kbd>Ctrl /</Kbd></Button></Dialog.Trigger>
        <Dialog.Content className={`review-${name}`} onInteractOutside={event => event.preventDefault()}
          onCloseAutoFocus={event => {
            const invoker = shortcutInvoker.current;
            shortcutInvoker.current = null;
            if (invoker?.isConnected) {
              invoker.focus();
              if (invoker === document.activeElement) event.preventDefault();
            }
          }}>
          <Dialog.Title>{name} review</Dialog.Title>
          <Dialog.Description>Confirm your notification preferences.</Dialog.Description>
          <Popover.Root>
            <Popover.Trigger asChild><Button>Details</Button></Popover.Trigger>
            <Popover.Content aria-label="Delivery"><Popover.Close asChild><Button>Close details</Button></Popover.Close></Popover.Content>
          </Popover.Root>
          <Dialog.Close asChild><Button variant="primary">Done</Button></Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>
    </ThemeProvider>
  );
}

function IdentityExample() {
  const [details, setDetails] = useState(true);
  const [reverse, setReverse] = useState(false);
  const [override, setOverride] = useState(false);
  const [innerLabel, setInnerLabel] = useState(false);
  const [renamed, setRenamed] = useState(false);
  const help = [
    <Dialog.Description key="first" id="first-help">First step.</Dialog.Description>,
    <Dialog.Description key="second" asChild id="ignored-help"><p id="second-help">Second step.</p></Dialog.Description>,
    <Dialog.Description key="third">Final step.</Dialog.Description>,
  ];
  const markRef = (node: HTMLElement | null) => { if (node) node.dataset.ref = 'present'; };
  return <Dialog.Root modal={false}>
    <Dialog.Trigger ref={markRef} asChild>
      <Button {...(override ? { 'aria-controls': 'note-panel external-help' } : {})}>Check identity</Button>
    </Dialog.Trigger>
    <Dialog.Content id="note-panel" ref={markRef} onInteractOutside={event => event.preventDefault()}
      {...(override ? { 'aria-labelledby': 'external-name', 'aria-describedby': 'external-help' } : {})}>
      {details && <Dialog.Title id="note-title" ref={markRef}>Instructions</Dialog.Title>}
      {details && (reverse ? help.reverse() : help)}
      <span hidden id="external-name">Alternate name</span>
      <span hidden id="external-help">Alternate help</span>
      <Button onClick={() => setDetails(!details)}>Toggle details</Button>
      <Button onClick={() => setReverse(!reverse)}>Reverse steps</Button>
      <Button onClick={() => setOverride(!override)}>Toggle overrides</Button>
      <Dialog.Root modal={false}>
        <Dialog.Trigger asChild><Button>Open nested</Button></Dialog.Trigger>
        <Dialog.Content asChild id="ignored-content">
          <section id={renamed ? 'updated-panel' : 'nested-panel'}
            {...(innerLabel ? { 'aria-label': 'Direct name', 'aria-describedby': undefined } : {})}>
            <Dialog.Title asChild id="ignored-title">
              <h3 id={renamed ? 'updated-title' : 'nested-title'}>Nested instructions</h3>
            </Dialog.Title>
            <Dialog.Description id={renamed ? 'updated-help' : 'nested-help'}>Nested help.</Dialog.Description>
            <Button onClick={() => setInnerLabel(!innerLabel)}>Switch label</Button>
            <Button onClick={() => setRenamed(!renamed)}>Change IDs</Button>
          </section>
        </Dialog.Content>
      </Dialog.Root>
    </Dialog.Content>
  </Dialog.Root>;
}

function RecordControls() {
  const [color, choose] = useState('Blue');
  const [files, change] = useState<File[]>([]);
  const [retrying, retry] = useState(false);
  const [more, load] = useState(false);
  return <section aria-label="Record controls">
    <ColorSwatchPicker label="Series" colors={[{name:'Blue', color:'#2055ae'}, {name:'Rose', color:'#bb2255'}]} value={color} onChange={choose} />
    <FileDropzone label="Proofs" files={files} onChange={change} accept=".txt" maxBytes={8}
      state={() => retrying ? { progress: 65 } : { error: 'Offline' }} onRetry={() => retry(true)} />
    <ActivityFeed events={[{ id:'1', actor:'Studio', time:'Now', action:'updated', target:'Proofs', details:'Two drafts' },
      ...(more ? [{id:'2', actor:'Studio', time:'Earlier', action:'started', target:'Review'}] : [])]}
      onLoadMore={more ? undefined : () => load(true)} />
  </section>;
}

export function App() {
  return <>
    <main>
      <Workspace theme="light" name="North" />
      <Workspace theme="dark" name="South" />
    </main>
    <aside onKeyDown={event => {
      if (event.key === 'Escape') event.currentTarget.dataset.escape = event.defaultPrevented ? 'cancelled' : 'received';
    }}>
      <input type="search" aria-label="Host search" />
      <ThemeProvider theme="dark"><ThemeProvider><Badge>System</Badge></ThemeProvider></ThemeProvider>
      <button type="button" id="outside">Unrelated</button>
      <Dialog.Root>
        <Dialog.Trigger asChild><Button>Standalone</Button></Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>Standalone modal</Dialog.Title>
          <Dialog.Description>Works without a provider.</Dialog.Description>
          <Dialog.Close asChild><Button>Cancel</Button></Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>
    </aside>
    <section style={{ background: 'white', color: '#222' }} aria-label="Plain host">
      <Button variant="ghost">Standalone ghost</Button>
      <IdentityExample />
      <RecordControls />
      <Dialog.Root modal={false}>
        <Dialog.Trigger asChild><Button>Open note</Button></Dialog.Trigger>
        <Dialog.Content asChild>
          <section>
            <Dialog.Title>Personal note</Dialog.Title>
            <Dialog.Description>Only you can read this note.</Dialog.Description>
            <Dialog.Description>It stays local.</Dialog.Description>
            <Input aria-label="Note" />
            <Dialog.Close asChild><Button>Dismiss note</Button></Dialog.Close>
          </section>
        </Dialog.Content>
      </Dialog.Root>
      <Tabs.Root defaultValue="one">
        <Tabs.List aria-label="Host views">
          <Tabs.Trigger value="one">One</Tabs.Trigger>
          <Tabs.Trigger value="two">Two</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="one">First page</Tabs.Content>
        <Tabs.Content value="two">Second page</Tabs.Content>
      </Tabs.Root>
    </section>
  </>;
}
