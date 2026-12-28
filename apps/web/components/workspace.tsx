import type { CSSProperties, ReactNode, Ref } from 'react'
import { faceColors, issues, listOrder, statuses, type Person, type Status } from '@/lib/content'

/** The app screen drawn on the page. Swap it for a real screenshot when there is one. */

export function StatusDot({ status, style }: { status: Status; style?: CSSProperties }) {
  const { color, fill } = statuses[status]
  return <span className="so" style={{ '--c': color, '--d': fill, ...style } as CSSProperties} />
}

export function Face({ person, style }: { person: Person; style?: CSSProperties }) {
  return (
    <span className="fa" style={{ '--c': faceColors[person], ...style } as CSSProperties}>
      {person}
    </span>
  )
}

function Group({ status }: { status: Status }) {
  const rows = issues.filter((issue) => issue.status === status)
  return (
    <>
      <div className="gh">
        <StatusDot status={status} />
        {status}
        <span>{rows.length}</span>
      </div>
      {rows.map((issue) => (
        <div className="is" key={issue.id}>
          <StatusDot status={issue.status} />
          <span className="id">{issue.id}</span>
          <span>{issue.title}</span>
          <span className="lb">{issue.label}</span>
          <Face person={issue.person} />
        </div>
      ))}
    </>
  )
}

interface WorkspaceProps {
  ref?: Ref<HTMLDivElement>
  className?: string
  style?: CSSProperties
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void
  /** Drawn over the list, such as the command menu. */
  children?: ReactNode
}

export function Workspace({ ref, className = '', style, onClick, children }: WorkspaceProps) {
  return (
    <div ref={ref} className={`ws ${className}`.trim()} style={style} onClick={onClick}>
      <aside>
        <b>
          <i />
          Orbit Labs
        </b>
        <p>
          Inbox<span>4</span>
        </p>
        <p className="on">Issues</p>
        <p>My issues</p>
        <h4>Views</h4>
        <p>This week</p>
        <p>Bugs</p>
        <p>Needs review</p>
        <h4>Workspace</h4>
        <p>Members</p>
        <p>Audit log</p>
        <p>Settings</p>
      </aside>
      <div className="mn">
        <div className="tb">
          <strong>Issues</strong>
          <span className="sg">
            <span className="on">List</span>
            <span>Board</span>
          </span>
          <span className="f" />
          <span className="bt">Filter</span>
          <span className="bt p">New</span>
        </div>
        {children}
        {listOrder.map((status) => (
          <Group key={status} status={status} />
        ))}
      </div>
    </div>
  )
}
