'use client';
import { useId, useRef, useState } from 'react';
import { Button, Empty, Field, Input, InputGroup, Label, Select } from '@darkmatter-ui/react';
import { scopeKey, Unavailable, useRequest, type Scope, type Option } from './admin-ui';
export type WorkspaceDraft = { name: string; slug: string; region?: string };
export type WorkspaceSetupProps = Scope & {
  prefix: string;
  regions?: readonly Option[];
  canCreate: boolean;
  onCreate?: (draft: WorkspaceDraft) => void | Promise<void>;
  onContinue: () => void | Promise<void>;
};
export function WorkspaceSetup(p: WorkspaceSetupProps) {
  return p.state ? (
    <Unavailable key={scopeKey(p)} {...p} />
  ) : (
    <Setup key={scopeKey(p, p.canCreate, !!p.onCreate, p.prefix, p.regions)} {...p} />
  );
}
function Setup({ prefix, regions, canCreate, onCreate, onContinue }: WorkspaceSetupProps) {
  const [name, setName] = useState(''),
    [slug, setSlug] = useState(''),
    [region, setRegion] = useState(regions?.[0]?.id),
    [ready, setReady] = useState(false),
    [invalid, setInvalid] = useState(false);
  const next = useRef<HTMLButtonElement>(null);
  const req = useRequest(() => next.current),
    id = useId();
  const blocked = !canCreate || !onCreate;
  const error = req.failed
    ? 'This address may be unavailable. Check the slug and try again.'
    : invalid && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
      ? 'Use lowercase letters, digits and single hyphens.'
      : '';
  if (ready)
    return (
      <Empty className="dm-ui dmx-setup">
        <strong>Workspace ready</strong>No records yet.
        <Button ref={next} variant="primary" disabled={req.pending} onClick={() => req.run(onContinue)}>
          Open workspace
        </Button>
        {req.failed && <span role="alert">Could not open workspace. Try again.</span>}
      </Empty>
    );
  return (
    <form
      className="dm-ui dmx-setup"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (blocked || req.pending) return;
        setInvalid(true);
        if (!name.trim() || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return;
        void req.run(
          () => onCreate({ name: name.trim(), slug, ...(region ? { region } : {}) }),
          () => setReady(true),
        );
      }}
    >
      <h2>Create a workspace</h2>
      {blocked && <span>Creation unavailable</span>}
      <fieldset disabled={blocked || req.pending}>
        <Field label="Workspace name" error={invalid && !name.trim() ? 'Enter a name.' : undefined}>
          <Input required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <div>
          <Label htmlFor={id}>URL slug</Label>
          <InputGroup leading={prefix}>
            <Input
              id={id}
              required
              aria-invalid={!!error}
              aria-describedby={error ? id + '-error' : undefined}
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                req.clear();
              }}
            />
          </InputGroup>
          {error && (
            <small role="alert" id={id + '-error'}>
              {error}
            </small>
          )}
        </div>
        {!!regions?.length && (
          <Field label="Region">
            <Select value={region} onChange={(e) => setRegion(e.target.value)}>
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Button type="submit" variant="primary">
          Create workspace
        </Button>
      </fieldset>
    </form>
  );
}
