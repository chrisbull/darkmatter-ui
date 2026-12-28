'use client';
import { useState } from 'react';
import { Button } from '@darkmatter-ui/react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  IssueDrag,
  StatusGroup,
  useIssueView,
  AddIssue,
  Glyph,
  groups,
  IssueRow,
  moveIssue,
  type Issue,
  type ViewProps,
} from './issue-tools';

// Keep children beside their parent within a group. Cycles, filtered parents
// and children in a different state must never hide a record.
function order(rows: Issue[]) {
  const seen = new Set<string>();
  const ordered: Issue[] = [];
  const children = new Map<string, Issue[]>();
  const ids = new Set(rows.map((row) => row.id));
  for (const issue of rows)
    if (issue.parentId) {
      const list = children.get(issue.parentId) ?? [];
      list.push(issue);
      children.set(issue.parentId, list);
    }
  function append(issue: Issue) {
    if (seen.has(issue.id)) return;
    seen.add(issue.id);
    ordered.push(issue);
    children.get(issue.id)?.forEach(append);
  }
  rows.filter((row) => !row.parentId || !ids.has(row.parentId)).forEach(append);
  rows.forEach(append);
  return ordered;
}
function listGroups(view: ViewProps) {
  const { group, issues } = view;
  if (group === undefined || group === 'status') return groups(issues, view.statuses);
  const buckets = new Map<string, Issue[]>();
  for (const issue of issues) {
    const key =
      group === 'priority'
        ? (issue.priority ?? 'No priority')
        : group === 'assignee'
          ? (issue.assignee ?? 'Unassigned')
          : 'All';
    const bucket = buckets.get(key) ?? [];
    bucket.push(issue);
    buckets.set(key, bucket);
  }
  return Array.from(buckets, ([label, rows]) => ({
    status: { id: `${group}:${label}`, label, tone: 'neutral' as const },
    rows,
  }));
}
export function IssueList(input: ViewProps) {
  const { view, feedback } = useIssueView(input);
  const [folded, setFolded] = useState<string[]>([]);
  return (
    <IssueDrag view={view}>
      {feedback}
      <div data-dmx-drag-root="" className="dmx-list dm-ui" onKeyDown={moveIssue}>
        {listGroups(view).map(({ status, rows }) => {
          const closed = folded.includes(status.id);
          const expand = () => setFolded(folded.filter((id) => id !== status.id));
          return (
            <StatusGroup key={JSON.stringify([view.statusScope, status.id])} status={status}>
              {view.group !== '' && (
                <div className="dmx-strip">
                  <Button
                    variant="ghost"
                    aria-expanded={!closed}
                    onClick={() => (closed ? expand() : setFolded([...folded, status.id]))}
                  >
                    {closed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                    <Glyph status={status} />
                    {status.label}
                    <small>{rows.length}</small>
                  </Button>
                  {view.onCreate && (!view.group || view.group === 'status') && status.id && (
                    <AddIssue status={status} expand={expand} onCreate={view.onCreate} />
                  )}
                </div>
              )}
              {!closed &&
                order(rows).map((issue) => (
                  <IssueRow key={issue.id} issue={issue} view={view} child={!!issue.parentId} />
                ))}
            </StatusGroup>
          );
        })}
      </div>
    </IssueDrag>
  );
}
