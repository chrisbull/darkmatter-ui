'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityFeed, Badge, Button, Dialog, IconButton } from '@darkmatter-ui/react';
import { ArrowLeft, CornerDownRight, Link2, Paperclip, Pencil, Plus, X } from 'lucide-react';
import { CreateIssue } from './record-composer';
import {
  creationStatus,
  useRecordStatus,
  relationships,
  StatusPicker,
  type Issue,
  type IssueActions,
} from './record-fields';

export type RecordInspectorProps = {
  issue: Issue;
  issues?: readonly Issue[];
  actions: IssueActions;
  close: () => void;
  restoreFocus?: () => void;
  render?: (issue: Issue) => ReactNode;
  renderChart?: (issue: Issue) => ReactNode;
  onOpen?: (issue: Issue) => void;
  onRequestEdit?: (issue: Issue) => void;
  onLoadMore?: (id: string) => void;
  loading?: boolean;
};

export function RecordInspector({
  issue,
  issues = [],
  actions,
  close,
  restoreFocus,
  render,
  renderChart,
  onOpen,
  onRequestEdit,
  onLoadMore,
  loading,
}: RecordInspectorProps) {
  const session = JSON.stringify([actions.statusScope, issue.id]);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const add = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLButtonElement>(null);
  const status = useRecordStatus(actions, [issue.id]);
  const childStatus = creationStatus(actions.statuses, issue.statusId);
  const canCreate = !!(childStatus && actions.onCreate);
  const children = issues.filter((row) => row.parentId === issue.id && row.id !== issue.id);
  const done = children.filter((child) => {
    const status = actions.statuses.find((s) => s.id === child.statusId);
    return status?.complete ?? status?.symbol === 'check';
  }).length;
  const links = issue.links ?? [];
  useLayoutEffect(() => {
    setAdding(false);
    setSaving(false);
    header.current?.focus();
  }, [session, canCreate]);
  function reference(id: string, label: string) {
    const target = issues.find((row) => row.id === id);
    const text = (
      <>
        <span className="dmx-id">{id}</span> {target?.title}
      </>
    );
    return (
      <div className="dmx-reference">
        <span>{label}</span>
        {target && onOpen ? (
          <Button variant="ghost" disabled={saving} onClick={() => onOpen(target)}>
            {text}
          </Button>
        ) : (
          <span>{text}</span>
        )}
      </div>
    );
  }
  return (
    <Dialog.Root
      open
      modal={false}
      onOpenChange={(open) => {
        if (!open && !saving) close();
      }}
    >
      <Dialog.Content
        aria-describedby={undefined}
        className="dmx-inspector"
        onInteractOutside={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => {
          if (restoreFocus) {
            event.preventDefault();
            // FocusScope unmount runs later. Never steal focus from a newly opened panel.
            if (document.activeElement === document.body) restoreFocus();
          }
        }}
      >
        <div className="dmx-line">
          <Button variant="ghost" className="dmx-inspector-back" disabled={saving} onClick={close}>
            <ArrowLeft size={14} />
            Back
          </Button>
          <span className="dmx-id">{issue.id}</span>
          {!render && onRequestEdit && (
            <Button variant="ghost" disabled={saving || status.busy} onClick={() => onRequestEdit(issue)}>
              <Pencil size={13} />
              Edit issue
            </Button>
          )}
          <IconButton ref={header} tooltip={false} label="Close details" disabled={saving} onClick={close}>
            <X size={16} />
          </IconButton>
        </div>
        <Dialog.Title>{issue.title}</Dialog.Title>
        {render ? (
          render(issue)
        ) : (
          <>
            <p>{issue.description || 'No description yet.'}</p>
            {issue.attachments?.map((file, i) => (
              <div className="dmx-line" key={i}>
                <Paperclip size={14} />
                {file.name}
              </div>
            ))}
            <dl>
              <dt>Status</dt>
              <dd>
                <StatusPicker
                  key={session}
                  statuses={actions.statuses}
                  busy={status.busy}
                  onStatus={status.onStatus}
                  ids={[issue.id]}
                  statusId={issue.statusId}
                />
                {status.feedback}
              </dd>
              <dt>Assignee</dt>
              <dd>{issue.assignee || 'Unassigned'}</dd>
              <dt>Priority</dt>
              <dd>{issue.priority || 'None'}</dd>
              <dt>Labels</dt>
              <dd>
                {issue.labels?.length
                  ? issue.labels.map((name) => {
                      const detail = issue.labelDetails?.find((label) => label.name === name);
                      return (
                        <Badge key={name} title={detail ? `${detail.color} · ${detail.scope}` : undefined}>
                          {name}
                        </Badge>
                      );
                    })
                  : 'None'}
              </dd>
              {issue.project && (
                <>
                  <dt>Project</dt>
                  <dd>{issue.project}</dd>
                </>
              )}
              {issue.milestone && (
                <>
                  <dt>Milestone</dt>
                  <dd>{issue.milestone}</dd>
                </>
              )}
            </dl>
            {(issue.parentId || links.length > 0) && (
              <section>
                <h3>
                  <Link2 size={14} />
                  Relationships
                </h3>
                {issue.parentId && reference(issue.parentId, 'Parent')}
                {links.map(({ id, type }) => (
                  <div key={`${id}:${type}`}>{reference(id, relationships[type])}</div>
                ))}
              </section>
            )}
            {(children.length > 0 || canCreate || renderChart) && (
              <section>
                <h3>
                  <CornerDownRight size={14} />
                  Children{' '}
                  <span>
                    {done} of {children.length} complete
                  </span>
                </h3>
                {children.length > 0 && (
                  <progress aria-label="Children complete" max={children.length} value={done} />
                )}
                {renderChart?.(issue)}
                {children.map((child) => (
                  <div key={child.id}>
                    {reference(
                      child.id,
                      actions.statuses.find((s) => s.id === child.statusId)?.label ?? 'Unmapped',
                    )}
                  </div>
                ))}
                {childStatus &&
                  actions.onCreate &&
                  (adding ? (
                    <CreateIssue
                      key={session}
                      draft={{ statusId: childStatus, parentId: issue.id }}
                      onCreate={actions.onCreate}
                      onSavingChange={setSaving}
                      onClose={() => {
                        setAdding(false);
                        requestAnimationFrame(() => add.current?.focus());
                      }}
                    />
                  ) : (
                    <Button variant="ghost" ref={add} onClick={() => setAdding(true)}>
                      <Plus size={14} />
                      Add child
                    </Button>
                  ))}
              </section>
            )}
            <section>
              <h3>Activity</h3>
              {!issue.activity?.length && !loading && <p>No activity yet.</p>}
              <ActivityFeed
                events={issue.activity ?? []}
                onLoadMore={onLoadMore ? () => onLoadMore(issue.id) : undefined}
                loading={loading}
              />
            </section>
          </>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
