'use client';
import { useId, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button, Input, Select, Switch } from '@darkmatter-ui/react';
import { recoverFocus, Prompt, scopeKey, Unavailable, useRequest, type Scope, type Option } from './admin-ui';
export type Preferences = {
  notifications: (Option & { description: string; enabled: boolean })[];
  labels: (Option & { color: string })[];
  statuses: (Option & { group: string })[];
};
export type SettingsProps = Scope & {
  value: Preferences;
  colors: readonly (Option & { swatch: string })[];
  groups: readonly Option[];
  canEdit: boolean;
  onSave?: (next: Preferences) => void | Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
};
const sections = ['Notifications', 'Labels', 'Workflow'] as const;
type Section = (typeof sections)[number];
function ReferenceSelect({
  options,
  kind,
  ...props
}: React.ComponentProps<typeof Select> & {
  options: readonly Option[];
  kind: 'color' | 'group';
  value: string;
}) {
  const warning = useId();
  const missing = !options.some((o) => o.id === props.value);
  return (
    <>
      <Select {...props} aria-invalid={missing || undefined} aria-describedby={missing ? warning : undefined}>
        {missing && (
          <option value={props.value} disabled>
            Unavailable {kind}
          </option>
        )}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </Select>
      {missing && (
        <small id={warning} role="alert">
          Choose an available {kind}.
        </small>
      )}
    </>
  );
}
export function Settings(p: SettingsProps) {
  return p.state ? (
    <Unavailable key={scopeKey(p)} {...p} />
  ) : (
    <Editor key={scopeKey(p, p.canEdit, !!p.onSave)} {...p} />
  );
}
function Editor(p: SettingsProps) {
  const [section, setSection] = useState<Section>('Notifications'),
    [detail, setDetail] = useState(false),
    [search, setSearch] = useState('');
  const [leave, setLeave] = useState<{ action?: () => void; trigger: HTMLElement } | null>(null);
  const [edit, setEdit] = useState<{ base: Preferences; draft: Preferences }>();
  // Only replay changed fields. Unrelated host edits, additions and ordering survive retries.
  let removed = false;
  function rebase<T extends Option>(current: T[], base: T[], edited: T[], fields: (keyof T)[]) {
    const changes = new Map<string, Partial<T>>();
    for (const row of edited) {
      const original = base.find((x) => x.id === row.id);
      if (!original) continue;
      const patch: Partial<T> = {};
      for (const field of fields) if (row[field] !== original[field]) patch[field] = row[field];
      if (Object.keys(patch).length) changes.set(row.id, patch);
    }
    const result = current.map((row) => {
      const patch = changes.get(row.id);
      changes.delete(row.id);
      return patch ? { ...row, ...patch } : row;
    });
    if (changes.size) removed = true;
    return result;
  }
  const draft: Preferences = edit
    ? {
        notifications: rebase(p.value.notifications, edit.base.notifications, edit.draft.notifications, [
          'enabled',
        ]),
        labels: rebase(p.value.labels, edit.base.labels, edit.draft.labels, ['label', 'color']),
        statuses: rebase(p.value.statuses, edit.base.statuses, edit.draft.statuses, ['label', 'group']),
      }
    : p.value;
  const dirty = removed || (!!edit && JSON.stringify(draft) !== JSON.stringify(p.value));
  const heading = useRef<HTMLHeadingElement>(null),
    back = useRef<HTMLButtonElement>(null),
    current = useRef<HTMLButtonElement>(null),
    query = useRef<HTMLInputElement>(null);
  const move = useRef<string | null>(null),
    pane = useRef(false);
  useLayoutEffect(() => {
    if (move.current !== null) {
      recoverFocus(
        Array.from(heading.current?.parentElement?.querySelectorAll('select') ?? []).find(
          (el) => el.getAttribute('aria-label') === `Group ${move.current}`,
        ),
      );
      move.current = null;
    }
    if (pane.current) {
      recoverFocus(...(detail ? [back.current, heading.current] : [current.current, query.current]));
      pane.current = false;
    }
  });
  const req = useRequest(() => heading.current),
    readOnly = !p.canEdit || !p.onSave,
    disabled = readOnly || req.pending || removed;
  const notify = useRef(p.onDirtyChange);
  useEffect(() => {
    notify.current = p.onDirtyChange;
  }, [p.onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    notify.current?.(true);
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      notify.current?.(false);
    };
  }, [dirty]);
  function update(patch: Partial<Preferences>) {
    if (!disabled) {
      req.clear();
      setEdit({ base: p.value, draft: { ...draft, ...patch } });
    }
  }
  function navigate(action: (() => void) | undefined, trigger: HTMLElement) {
    if (req.pending) return;
    if (dirty) setLeave({ action, trigger });
    else action?.();
  }
  function reset() {
    req.clear();
    setEdit(undefined);
    setLeave(null);
  }
  const visible = sections.filter((s) => s.toLowerCase().includes(search.toLowerCase().trim()));
  const unnamed = [...draft.labels, ...draft.statuses].some((row) => !row.label.trim());
  const missingGroup = (id: string) => !p.groups.some((group) => group.id === id);
  const orphaned = draft.statuses.some((row) => missingGroup(row.group));
  const invalid =
    unnamed || orphaned || draft.labels.some((row) => !p.colors.some((color) => color.id === row.color));
  const groups = orphaned ? [...p.groups, null] : p.groups;
  return (
    <div className="dm-ui dmx-settings" data-detail={detail}>
      <nav aria-label="Settings">
        <Input
          ref={query}
          type="search"
          aria-label="Search settings"
          placeholder="Search settings"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {['Personal', 'Workspace'].map((group, i) => {
          const list = visible.filter((s) => (i ? s !== 'Notifications' : s === 'Notifications'));
          return (
            !!list.length && (
              <div key={group}>
                <small>{group}</small>
                {list.map((s) => (
                  <Button
                    ref={s === section ? current : undefined}
                    key={s}
                    disabled={req.pending}
                    variant="ghost"
                    aria-current={s === section ? 'page' : undefined}
                    onClick={(e) => {
                      if (s === section) {
                        pane.current = true;
                        setDetail(true);
                      } else
                        navigate(() => {
                          pane.current = true;
                          setSection(s);
                          setDetail(true);
                        }, e.currentTarget);
                    }}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            )
          );
        })}
        {!visible.length && <Button onClick={() => setSearch('')}>No matches · Reset</Button>}
      </nav>
      <section>
        <Button
          ref={back}
          className="dmx-back-settings"
          disabled={req.pending}
          onClick={(e) =>
            navigate(() => {
              pane.current = true;
              setDetail(false);
            }, e.currentTarget)
          }
        >
          Back
        </Button>
        <h2 ref={heading} tabIndex={-1}>
          {section}
        </h2>
        {removed && (
          <span role="alert">An edited item was removed. Cancel to discard your edits and reload.</span>
        )}
        {readOnly && <small>Read only</small>}
        {section === 'Notifications' &&
          draft.notifications.map((n) => (
            <label className="dmx-pref" key={n.id}>
              <span>
                {n.label}
                <small>{n.description}</small>
              </span>
              <Switch
                aria-label={n.label}
                disabled={disabled}
                checked={n.enabled}
                onChange={(e) =>
                  update({
                    notifications: draft.notifications.map((x) =>
                      x === n ? { ...x, enabled: e.target.checked } : x,
                    ),
                  })
                }
              />
            </label>
          ))}
        {section === 'Labels' &&
          draft.labels.map((l, i) => (
            <div className="dmx-pref" key={l.id}>
              <Input
                aria-label={`Label ${i + 1}`}
                disabled={disabled}
                value={l.label}
                onChange={(e) =>
                  update({ labels: draft.labels.map((x) => (x === l ? { ...x, label: e.target.value } : x)) })
                }
              />
              <span
                className="dmx-swatch"
                style={{ backgroundColor: p.colors.find((c) => c.id === l.color)?.swatch }}
              />
              <ReferenceSelect
                kind="color"
                options={p.colors}
                disabled={disabled}
                aria-label={`Color ${i + 1}`}
                value={l.color}
                onChange={(e) =>
                  update({ labels: draft.labels.map((x) => (x === l ? { ...x, color: e.target.value } : x)) })
                }
              />
            </div>
          ))}
        {section === 'Workflow' &&
          groups.map((group) => (
            <div key={group ? `group:${group.id}` : 'missing'}>
              <small>{group?.label ?? 'Unavailable group'}</small>
              {draft.statuses
                .filter((s) => (group ? s.group === group.id : missingGroup(s.group)))
                .map((s) => (
                  <div className="dmx-pref" key={s.id}>
                    <Input
                      aria-label={`Status ${s.id}`}
                      value={s.label}
                      disabled={disabled}
                      onChange={(e) =>
                        update({
                          statuses: draft.statuses.map((x) =>
                            x === s ? { ...x, label: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <ReferenceSelect
                      kind="group"
                      options={p.groups}
                      aria-label={`Group ${s.id}`}
                      value={s.group}
                      disabled={disabled}
                      onChange={(e) => {
                        if (document.activeElement === e.currentTarget) move.current = s.id;
                        update({
                          statuses: draft.statuses.map((x) =>
                            x === s ? { ...x, group: e.target.value } : x,
                          ),
                        });
                      }}
                    />
                  </div>
                ))}
            </div>
          ))}
        {unnamed && <span role="alert">Enter a name for each label and status.</span>}
        {req.failed && dirty && <span role="alert">Changes not saved. Try again.</span>}
        <footer className="dmx-admin-actions">
          <Button
            disabled={readOnly || req.pending || !dirty}
            onClick={(e) => navigate(undefined, e.currentTarget)}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={disabled || !dirty || invalid}
            onClick={() => {
              if (p.onSave && !disabled && dirty && !invalid) void req.run(() => p.onSave!(draft), reset);
            }}
          >
            Save
          </Button>
        </footer>
      </section>
      {leave && (
        <Prompt
          title="Discard changes?"
          description={
            leave.action
              ? 'Continue to another section with your edits, or discard them.'
              : 'Your unsaved edits will be lost.'
          }
          trigger={leave.trigger}
          fallback={() => heading.current}
          close={() => setLeave(null)}
        >
          <div className="dmx-admin-actions">
            <Button onClick={() => setLeave(null)}>Keep editing</Button>
            {leave.action && (
              <Button
                onClick={() => {
                  setLeave(null);
                  leave.action?.();
                }}
              >
                Continue with edits
              </Button>
            )}
            <Button
              variant="danger"
              onClick={() => {
                reset();
                leave.action?.();
              }}
            >
              Discard
            </Button>
          </div>
        </Prompt>
      )}
    </div>
  );
}
