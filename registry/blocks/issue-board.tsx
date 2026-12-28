'use client';
import { IssueDrag, StatusGroup, useIssueView, AddIssue, Glyph, groups, IssueRow, moveIssue, type ViewProps } from './issue-tools';
export function IssueBoard(input: ViewProps) {
  const { view, feedback } = useIssueView(input);
  return (
    <IssueDrag view={view}>
      {feedback}
      <div data-dmx-drag-root="" className="dmx-board dm-ui" role="group" aria-label="Issue board" onKeyDown={moveIssue}>
        {groups(view.issues, view.statuses).map(({ status, rows }) => (
          <StatusGroup key={JSON.stringify([view.statusScope, status.id])} status={status} card>
            <div className="dmx-strip">
              <strong className="dmx-line">
                <Glyph status={status} />
                {status.label}
                <small>{rows.length}</small>
              </strong>
              {view.onCreate && status.id && <AddIssue status={status} onCreate={view.onCreate} />}
            </div>
            {!rows.length && (
              <div tabIndex={0} role="group" data-empty="" aria-label={`Empty column: ${status.label}`}>
                No issues
              </div>
            )}
            {rows.map((issue) => (
              <IssueRow key={issue.id} issue={issue} view={view} card />
            ))}
          </StatusGroup>
        ))}
      </div>
    </IssueDrag>
  );
}
