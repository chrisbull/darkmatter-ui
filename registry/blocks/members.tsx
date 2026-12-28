'use client';
import { useRef, useState, useLayoutEffect } from 'react';
import { Button, Field, Input, Select } from '@darkmatter-ui/react';
import { DataTable, type Column } from './data-table';
import { Filter, Prompt, scopeKey, Unavailable, useRequest, type Option, type Scope } from './admin-ui';
export type Member = {
  id: string;
  name: string;
  role: string;
  status: 'active' | 'pending' | 'suspended';
  canChangeRole?: boolean;
  canSuspend?: boolean;
};
export type MembersProps = Scope & {
  rows: readonly Member[];
  roles: readonly Option[];
  canInvite?: boolean;
  readOnly?: boolean;
  onInvite?: (email: string, role: string) => void | Promise<void>;
  onRoleChange?: (id: string, role: string) => void | Promise<void>;
  onSuspend?: (id: string) => void | Promise<void>;
};
const statuses = [
  { id: 'active', label: 'Active' },
  { id: 'pending', label: 'Pending invitation' },
  { id: 'suspended', label: 'Suspended' },
];
export function Members(p: MembersProps) {
  if (p.state) return <Unavailable key={scopeKey(p)} {...p} />;
  return <Directory key={scopeKey(p, p.readOnly)} {...p} />;
}
function Directory(p: MembersProps) {
  const [role, setRole] = useState(''),
    [status, setStatus] = useState('');
  if (role && !p.roles.some((option) => option.id === role)) setRole('');
  return (
    <div className="dm-ui dmx-admin">
      <div className="dmx-admin-filters">
        <Filter label="role" options={p.roles} value={role} set={setRole} />
        <Filter label="status" options={statuses} value={status} set={setStatus} />
        {p.readOnly && <small>Read only</small>}
      </div>
      <MemberTable
        {...p}
        rows={p.rows.filter((r) => (!role || role === r.role) && (!status || status === r.status))}
        reset={
          role || status
            ? () => {
                setRole('');
                setStatus('');
              }
            : undefined
        }
      />
    </div>
  );
}
function MemberTable(p: MembersProps & { reset?: () => void }) {
  const [email, setEmail] = useState(''),
    [inviteRole, setInviteRole] = useState('');
  const [prompt, setPrompt] = useState<{ member?: Member; trigger: HTMLElement }>();
  const invite = useRef<HTMLButtonElement>(null),
    root = useRef<HTMLDivElement>(null);
  const fallback = () => (invite.current && !invite.current.disabled ? invite.current : root.current);
  const req = useRequest(fallback);
  const [changing, setChanging] = useState<Member>();
  const latest = (snapshot: Member) =>
    p.rows.find((r) => r.id === snapshot.id && r.role === snapshot.role && r.name === snapshot.name);
  const person = prompt?.member && latest(prompt.member);
  const canInvite = !p.readOnly && p.canInvite && !!p.onInvite && !!p.roles.length;
  const canSuspend = (r: Member) => !p.readOnly && r.status === 'active' && r.canSuspend && !!p.onSuspend;
  const canChange = (r: Member) =>
    !p.readOnly && r.status === 'active' && r.canChangeRole && !!p.onRoleChange;
  const stalePrompt =
    !!prompt &&
    (prompt.member
      ? !person || !canSuspend(person)
      : !canInvite || (!!inviteRole && !p.roles.some((role) => role.id === inviteRole)));
  const currentRole = changing && latest(changing);
  const staleRole = !!changing && (!currentRole || !canChange(currentRole));
  // Keep the lock until settlement even if its target disappears. Do not surface stale errors.
  useLayoutEffect(() => {
    if (stalePrompt || staleRole) {
      req.invalidate();
      setPrompt(undefined);
      setEmail('');
      setInviteRole('');
      setChanging(undefined);
    }
  }, [stalePrompt, staleRole]);
  function close() {
    setPrompt(undefined);
    req.clear();
    setEmail('');
    setInviteRole('');
  }
  const roleName = (r: Member) => p.roles.find((o) => o.id === r.role)?.label ?? r.role;
  const columns: Column<Member>[] = [
    { id: 'name', label: 'Member', width: 210, value: (r) => r.name },
    {
      id: 'role',
      label: 'Role',
      value: roleName,
      render: (r) =>
        canChange(r) ? (
          <Select
            aria-label={`Role for ${r.name}`}
            disabled={req.pending}
            value={r.role}
            onChange={(e) => {
              const id = e.target.value;
              if (!req.pending && canChange(r) && id !== r.role && p.roles.some((o) => o.id === id)) {
                setChanging(r);
                void req.run(
                  () => p.onRoleChange!(r.id, id),
                  () => setChanging(undefined),
                );
              }
            }}
          >
            {!p.roles.some((o) => o.id === r.role) && (
              <option disabled value={r.role}>
                {r.role}
              </option>
            )}
            {p.roles.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </Select>
        ) : (
          roleName(r)
        ),
    },
    {
      id: 'status',
      label: 'Status',
      width: 190,
      value: (r) => statuses.find((o) => o.id === r.status)!.label,
    },
  ];
  if (p.rows.some(canSuspend))
    columns.push({
      id: 'actions',
      label: 'Actions',
      sortable: false,
      value: () => '',
      render: (r) =>
        canSuspend(r) && (
          <Button
            variant="ghost"
            disabled={req.pending}
            aria-label={`Suspend ${r.name}`}
            onClick={(e) => {
              req.clear();
              setChanging(undefined);
              setPrompt({ member: r, trigger: e.currentTarget });
            }}
          >
            Suspend
          </Button>
        ),
    });
  const failure = req.failed && <span role="alert">Request failed. Try again.</span>;
  return (
    <div ref={root} tabIndex={-1} aria-label="Member directory" role="group">
      {!prompt && !staleRole && failure}
      <DataTable
        workspaceKey={p.workspaceKey}
        label="Members"
        columns={columns}
        rows={p.rows}
        getRowId={(r) => r.id}
        resetExternalFilters={p.reset}
        trailing={
          <Button
            ref={invite}
            variant="primary"
            disabled={!canInvite || req.pending}
            onClick={(e) => {
              if (canInvite) {
                req.clear();
                setChanging(undefined);
                setPrompt({ trigger: e.currentTarget });
              }
            }}
          >
            Invite
          </Button>
        }
      />
      {prompt && !stalePrompt && (
        <Prompt
          title={person ? `Suspend ${person.name}?` : 'Invite a member'}
          description={
            person
              ? 'This member will lose workspace access.'
              : 'Choose the access level for this invitation.'
          }
          trigger={prompt.trigger}
          fallback={fallback}
          close={close}
          busy={req.pending}
        >
          {person ? (
            <>
              <Button disabled={req.pending} onClick={close}>
                Cancel
              </Button>
              <Button
                variant="danger"
                disabled={req.pending}
                onClick={() => {
                  if (canSuspend(person)) void req.run(() => p.onSuspend!(person.id), close);
                }}
              >
                Confirm suspension
              </Button>
            </>
          ) : (
            <form
              className="dmx-invite"
              onSubmit={(e) => {
                e.preventDefault();
                if (canInvite && email.trim() && p.roles.some((r) => r.id === inviteRole))
                  void req.run(() => p.onInvite!(email.trim(), inviteRole), close);
              }}
            >
              <Field label="Email">
                <Input
                  type="email"
                  required
                  disabled={req.pending}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label="Invitation role">
                <Select
                  required
                  disabled={req.pending}
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                >
                  <option value="">Choose role</option>
                  {p.roles.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="dmx-admin-actions">
                <Button disabled={req.pending} onClick={close}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={req.pending}>
                  Send invitation
                </Button>
              </div>
            </form>
          )}
          {failure}
        </Prompt>
      )}
    </div>
  );
}
