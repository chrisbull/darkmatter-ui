'use client';

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import {
  Button,
  Checkbox,
  ColorSwatchPicker,
  Dialog,
  DropdownMenu as Menu,
  FileDropzone,
  IconButton,
  Input,
  Select,
} from '@darkmatter-ui/react';
import {
  ChartNoAxesColumnIncreasing,
  Ellipsis,
  Folder,
  Link2,
  Maximize2,
  Milestone,
  Minimize2,
  Tag,
  UserRound,
  X,
} from 'lucide-react';
import {
  creationStatus,
  PropertyPicker,
  relationships,
  StatusPicker,
  type Draft,
  type Issue,
  type IssueActions,
  type RecordLabel,
  type RecordLink,
} from './record-fields';

const colors = [
  { name: 'Violet', color: '#6654c5' },
  { name: 'Blue', color: '#276ad0' },
  { name: 'Teal', color: '#128077' },
  { name: 'Ochre', color: '#a46714' },
  { name: 'Rose', color: '#ba425e' },
];
const fields = [
  ['priority', 'Priority', ChartNoAxesColumnIncreasing],
  ['assignee', 'Assignee', UserRound],
  ['project', 'Project', Folder],
  ['milestone', 'Milestone', Milestone],
  ['labels', 'Labels', Tag],
] as const;

type Save = NonNullable<IssueActions['onCreate']>;
// A lock belongs to this mount, never a row ID reused in another workspace.
function useSubmission(onSave: Save, onSavingChange?: (saving: boolean) => void) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);
  useLayoutEffect(
    () => () => {
      lock.current = false;
    },
    [],
  );
  async function submit(draft: Draft, success: () => void) {
    if (lock.current) return;
    if (!draft.title.trim()) {
      setError('Enter a title.');
      return;
    }
    lock.current = true;
    setSaving(true);
    onSavingChange?.(true);
    setError('');
    let saved = false;
    try {
      await onSave({ ...draft, title: draft.title.trim() });
      saved = true;
    } catch {
      if (lock.current) setError('Could not save issue. Try again.');
    }
    if (!lock.current) return;
    lock.current = false;
    onSavingChange?.(false);
    setSaving(false);
    if (saved) success();
  }
  return { error, saving, submit };
}

function LabelEditor({
  existing,
  allowWorkspace,
  close,
  create,
  trigger,
}: {
  existing: string[];
  allowWorkspace?: boolean;
  close: () => void;
  create: (label: RecordLabel) => void;
  trigger: RefObject<HTMLButtonElement | null>;
}) {
  const [name, setName] = useState('');
  const [scope, setScope] = useState<RecordLabel['scope']>('personal');
  const [color, setColor] = useState(colors[0].name);
  const [error, setError] = useState('');
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Content
        aria-describedby={undefined}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          trigger.current?.focus();
        }}
      >
        <form
          className="dmx-nested"
          onSubmit={(e) => {
            e.preventDefault();
            const value = name.trim();
            if (!value) return setError('Enter a label name.');
            if (existing.some((label) => label.toLowerCase() === value.toLowerCase()))
              return setError('Label already exists.');
            create({ name: value, scope, color });
          }}
        >
          <Dialog.Title>New label</Dialog.Title>
          <Input
            aria-label="Label name"
            placeholder="Label name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <ColorSwatchPicker label="Label color" value={color} onChange={setColor} colors={colors} />
          <label>
            Scope{' '}
            <Select
              aria-label="Label scope"
              value={scope}
              onChange={(e) => setScope(e.target.value === 'workspace' ? 'workspace' : 'personal')}
            >
              <option value="personal">Personal</option>
              {allowWorkspace && <option value="workspace">Workspace</option>}
            </Select>
          </label>
          {error && <span role="alert">{error}</span>}
          <div className="dmx-editor-actions">
            <Button onClick={close}>Cancel</Button>
            <Button type="submit" variant="primary">
              Create label
            </Button>
          </div>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}

function LinkEditor({
  issues,
  links,
  close,
  add,
  trigger,
}: {
  issues: readonly Issue[];
  links: readonly RecordLink[];
  close: () => void;
  add: (link: RecordLink) => void;
  trigger: RefObject<HTMLButtonElement | null>;
}) {
  const [type, setType] = useState<RecordLink['type']>('related');
  const [id, setId] = useState(issues[0]?.id);
  const duplicate = links.some((link) => link.id === id && link.type === type);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Content
        aria-describedby={undefined}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          trigger.current?.focus();
        }}
      >
        <div className="dmx-nested">
          <Dialog.Title>Add relationship</Dialog.Title>
          <Select
            aria-label="Relationship type"
            value={type}
            onChange={(e) => setType(e.target.value as RecordLink['type'])}
          >
            {Object.entries(relationships).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
          <Select aria-label="Linked issue" value={id} onChange={(e) => setId(e.target.value)}>
            {issues.map((issue) => (
              <option key={issue.id} value={issue.id}>
                {issue.id} · {issue.title}
              </option>
            ))}
          </Select>
          {duplicate && <span role="alert">This link already exists.</span>}
          <div className="dmx-editor-actions">
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="primary"
              disabled={duplicate || !issues.some((i) => i.id === id)}
              onClick={() => add({ id, type })}
            >
              Add link
            </Button>
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export type RecordComposerProps = Pick<IssueActions, 'statuses' | 'options'> & {
  initial: Draft;
  savedChanges?: Partial<Draft>;
  issues?: readonly Issue[];
  editId?: string;
  expanded?: boolean;
  onSave: Save;
  onSaveDraft?: (draft: Draft, changes: Partial<Draft>) => void;
  onClearDraft?: () => void;
  onClose: () => void;
  restoreFocus?: () => void;
};
export function RecordComposer({
  initial,
  savedChanges,
  issues = [],
  statuses,
  options,
  editId,
  expanded = false,
  onSave,
  onSaveDraft,
  onClearDraft,
  onClose,
  restoreFocus,
}: RecordComposerProps) {
  // Keep only fields that the user touched. A host refresh (or a later
  // reopen) supplies the rest, including status changes made on the board.
  // An own property with value undefined is an intentional clear.
  const [changes, setChanges] = useState<Partial<Draft>>(
    () => savedChanges ?? (editId === undefined ? initial : {}),
  );
  const base =
    editId === undefined ? { title: '', statusId: initial.statusId, parentId: initial.parentId } : initial;
  const draft = { ...base, ...changes };
  const creating = editId === undefined;
  if (creating) draft.statusId = creationStatus(statuses, draft.statusId) ?? '';
  const unavailable = creating && !draft.statusId;
  const [large, expand] = useState(expanded);
  const [another, setAnother] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [nested, show] = useState<'label' | 'link' | 'discard'>();
  const title = useRef<HTMLInputElement>(null);
  const labels = useRef<HTMLButtonElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const discardOrigin = useRef<HTMLButtonElement | null>(null);
  const { saving, error, submit } = useSubmission(onSave);
  const targets = issues.filter((issue) => issue.id !== editId);
  const choices = (field: (typeof fields)[number][0]) => {
    const values =
      options?.[field] ??
      (field === 'priority' ? ['High', 'Normal', 'Low'] : issues.flatMap((i) => i[field] ?? []));
    return [
      ...new Set([
        ...values,
        ...[draft[field] ?? []].flat(),
        ...(field === 'labels' ? (draft.labelDetails?.map((l) => l.name) ?? []) : []),
      ]),
    ];
  };
  function change(patch: Partial<Draft>) {
    setChanges((previous) => ({ ...previous, ...patch }));
    setDirty(true);
  }
  function close() {
    if (saving || nested) return;
    if (!dirty) return onClose();
    discardOrigin.current = closeButton.current;
    show('discard');
  }
  function keep() {
    if (saving || !onSaveDraft) return;
    onSaveDraft(draft, changes);
    onClose();
  }
  function save() {
    if (nested || saving || unavailable) return;
    void submit(draft, () => {
      onClearDraft?.();
      if (editId !== undefined || !another) return onClose();
      setChanges({});
      setDirty(false);
      title.current?.focus();
    });
  }
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Content
        aria-describedby={undefined}
        className="dmx-composer"
        data-expanded={large}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          title.current?.focus();
        }}
        onEscapeKeyDown={(event) => {
          event.preventDefault();
          if (saving || nested || event.isComposing) return;
          // Escape can put a draft away without discarding it. Explicit discard always asks.
          if (dirty && onSaveDraft) keep();
          else close();
        }}
        onInteractOutside={(event) => {
          if (saving || nested) event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          if (restoreFocus) {
            event.preventDefault();
            // FocusScope unmount runs later. Never steal focus from a newly opened panel.
            if (document.activeElement === document.body) restoreFocus();
          }
        }}
      >
        <div className="dmx-editor-head">
          <Dialog.Title>
            {editId !== undefined
              ? `Edit ${editId}`
              : draft.parentId
                ? `Child of ${draft.parentId}`
                : 'New issue'}
          </Dialog.Title>
          <Menu.Root>
            <Menu.Trigger asChild>
              <IconButton tooltip={false} ref={more} label="More options" disabled={saving}>
                <Ellipsis size={16} />
              </IconButton>
            </Menu.Trigger>
            <Menu.Content
              onCloseAutoFocus={(e) => {
                if (nested) e.preventDefault();
              }}
            >
              <Menu.Item disabled={!targets.length} onSelect={() => show('link')}>
                <Link2 size={14} />
                Add relationship
              </Menu.Item>
              <Menu.Item
                onSelect={() => {
                  discardOrigin.current = more.current;
                  show('discard');
                }}
              >
                Discard draft
              </Menu.Item>
            </Menu.Content>
          </Menu.Root>
          <IconButton label={large ? 'Compact editor' : 'Expand editor'} onClick={() => expand(!large)}>
            {large ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </IconButton>
          <IconButton
            tooltip={false}
            ref={closeButton}
            label="Close editor"
            onClick={close}
            disabled={saving}
          >
            <X size={16} />
          </IconButton>
        </div>
        <div className="dmx-editor-body">
          <Input
            ref={title}
            className="dmx-editor-title"
            aria-label="Issue title"
            placeholder="Issue title"
            value={draft.title}
            readOnly={saving}
            onChange={(e) => change({ title: e.target.value })}
            aria-invalid={!!error && !draft.title.trim()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (!e.repeat) save();
              }
            }}
          />
          <textarea
            aria-label="Description"
            placeholder="Add a description…"
            value={draft.description ?? ''}
            readOnly={saving}
            onChange={(e) => change({ description: e.target.value })}
          />
          <div className="dmx-properties">
            <StatusPicker
              statuses={statuses}
              statusId={draft.statusId}
              ids={[]}
              composer
              busy={saving}
              onStatus={(_, statusId) => change({ statusId })}
            />
            {fields.map(([field, label, Icon]) => {
              const values = choices(field);
              const multi = field === 'labels';
              const selected = [draft[field] ?? []].flat();
              if (!multi && !values.length) return null;
              return (
                <PropertyPicker
                  key={field}
                  multiple={multi}
                  disabled={saving}
                  selected={selected}
                  search={multi || values.length > 6 ? `Search ${label.toLowerCase()}` : undefined}
                  choices={[
                    ...(!multi ? [{ id: '', label: 'None' }] : []),
                    ...values.map((value) => ({ id: value, label: value })),
                  ]}
                  onCreateLabel={multi ? () => show('label') : undefined}
                  onSelect={(value) => {
                    if (multi)
                      change({
                        labels: selected.includes(value)
                          ? selected.filter((item) => item !== value)
                          : [...selected, value],
                      });
                    else change({ [field]: value || undefined });
                  }}
                >
                  <Button
                    ref={multi ? labels : undefined}
                    aria-label={`${label}: ${selected.join(', ') || 'None'}`}
                    disabled={saving}
                  >
                    <Icon size={14} />
                    {selected.join(', ') || label}
                  </Button>
                </PropertyPicker>
              );
            })}
          </div>
          {draft.links?.map(({ id, type }, index) => (
            <div className="dmx-line" key={`${type}:${id}`}>
              <Link2 size={14} />
              {relationships[type]} {id}
              <IconButton
                label={`Remove link to ${id}`}
                disabled={saving}
                onClick={() => change({ links: draft.links?.filter((_, i) => i !== index) })}
              >
                <X size={14} />
              </IconButton>
            </div>
          ))}
          <FileDropzone
            label="Attach files or drop here"
            files={draft.attachments ?? []}
            disabled={saving}
            onChange={(attachments) => change({ attachments })}
          />
        </div>
        {unavailable && <span role="alert">No status is available for creation.</span>}
        {error && <span role="alert">{error}</span>}
        <div className="dmx-editor-actions">
          {onSaveDraft && (
            <Button variant="ghost" disabled={saving} onClick={keep}>
              Save draft
            </Button>
          )}
          {editId === undefined && (
            <label className="dmx-line">
              <Checkbox
                checked={another}
                disabled={saving}
                onCheckedChange={(checked) => setAnother(checked === true)}
              />
              Create another
            </label>
          )}
          <Button variant="primary" disabled={saving || unavailable} onClick={save}>
            {saving ? 'Saving…' : editId !== undefined ? 'Save changes' : 'Create'}
          </Button>
        </div>
        {nested === 'label' && (
          <LabelEditor
            trigger={labels}
            existing={choices('labels')}
            allowWorkspace={options?.allowWorkspaceLabels}
            close={() => show(undefined)}
            create={(label) => {
              change({
                labels: [...(draft.labels ?? []), label.name],
                labelDetails: [...(draft.labelDetails ?? []), label],
              });
              show(undefined);
            }}
          />
        )}
        {nested === 'link' && (
          <LinkEditor
            trigger={more}
            issues={targets}
            links={draft.links ?? []}
            close={() => show(undefined)}
            add={(link) => {
              change({ links: [...(draft.links ?? []), link] });
              show(undefined);
            }}
          />
        )}
        {nested === 'discard' && (
          <Dialog.Root
            open
            onOpenChange={(open) => {
              if (!open) show(undefined);
            }}
          >
            <Dialog.Content
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  show(undefined);
                }
              }}
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                discardOrigin.current?.focus();
              }}
            >
              <Dialog.Title>Discard changes?</Dialog.Title>
              <Dialog.Description>Your text, selections and attachments will be lost.</Dialog.Description>
              <div className="dmx-editor-actions">
                <Button onClick={() => show(undefined)}>Keep editing</Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    onClearDraft?.();
                    onClose();
                  }}
                >
                  Discard
                </Button>
              </div>
            </Dialog.Content>
          </Dialog.Root>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}

export function CreateIssue({
  draft,
  onCreate,
  onClose,
  onSavingChange,
}: {
  draft: Omit<Draft, 'title'>;
  onCreate: Save;
  onClose: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const [title, setTitle] = useState('');
  const { saving, error, submit } = useSubmission(onCreate, onSavingChange);
  return (
    <form
      className="dmx-create"
      aria-busy={saving}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          if (!saving) onClose();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        void submit({ ...draft, title }, onClose);
      }}
    >
      <Input
        autoFocus
        aria-label="Issue title"
        placeholder={draft.parentId ? 'Child issue title' : 'Issue title'}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        readOnly={saving}
        aria-invalid={!!error}
      />
      <Button type="submit" variant="primary" disabled={saving}>
        Create
      </Button>
      <IconButton label="Cancel creation" disabled={saving} onClick={onClose}>
        <X size={14} />
      </IconButton>
      {error && <span role="alert">{error}</span>}
    </form>
  );
}
