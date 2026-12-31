'use client'

import { useRef } from 'react'
import { boardLayout } from '@/lib/board-layout'
import { boardOrder, boardSteps, issues } from '@/lib/content'
import { showStep } from '@/lib/motion'
import { Scene } from './scene'
import { Face, StatusDot } from './workspace'

const STILL_AT = 0.62
/** Used until the frame can be measured. */
const FRAME = { width: 800, height: 600 }
const first = boardLayout(STILL_AT, FRAME.width, FRAME.height, true)

/** A list whose rows travel to their places on a board, then one issue opens. */
export function Board() {
  const captions = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)

  function onProgress(p: number, _el: HTMLElement, still: boolean) {
    const box = frame.current
    if (!box || !captions.current) return
    const next = boardLayout(p, box.clientWidth || FRAME.width, box.clientHeight || FRAME.height, still)

    box.querySelectorAll<HTMLElement>('.cd').forEach((card, i) => {
      const styles = next.cards[i]
      const [status, id, title, label, face] = card.children as unknown as HTMLElement[]
      Object.assign(card.style, styles.card)
      Object.assign(status.style, styles.status)
      Object.assign(id.style, styles.id)
      Object.assign(title.style, styles.title)
      Object.assign(label.style, styles.label)
      Object.assign(face.style, styles.face)
    })
    box.querySelectorAll<HTMLElement>('.cl').forEach((column, i) => Object.assign(column.style, next.columns[i]))
    box.querySelectorAll('.sg span').forEach((side, i) => side.classList.toggle('on', i === (next.board ? 1 : 0)))
    Object.assign(box.querySelector<HTMLElement>('.insp')!.style, next.inspector)
    showStep(captions.current.children as HTMLCollectionOf<HTMLElement>, next.step, still)
  }

  return (
    <Scene className="morph" stillAt={STILL_AT} onProgress={onProgress}>
      <div className="pin">
        <div className="dm-container in">
          <div className="cs" ref={captions}>
            {boardSteps.map((step) => (
              <div className="cc" key={step.title}>
                <h2>{step.title}</h2>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
          <div className="fr" ref={frame} aria-hidden="true">
            <div className="tb">
              <strong>Issues</strong>
              <span className="sg">
                <span>List</span>
                <span className="on">Board</span>
              </span>
              <span className="f" />
              <span className="bt">Display</span>
            </div>
            {boardOrder.map((status, i) => (
              <div className="cl" key={status} style={first.columns[i]}>
                <StatusDot status={status} />
                {status}
              </div>
            ))}
            {issues.map((issue, i) => {
              const styles = first.cards[i]
              return (
                <div className="cd" key={issue.id} style={styles.card}>
                  <StatusDot status={issue.status} style={styles.status} />
                  <span className="id" style={{ color: 'var(--mu)', ...styles.id }}>
                    {issue.id}
                  </span>
                  <span className="t" style={styles.title}>
                    {issue.title}
                  </span>
                  <span className="lb" style={styles.label}>
                    {issue.label}
                  </span>
                  <Face person={issue.person} style={styles.face} />
                </div>
              )
            })}
            <div className="insp" style={first.inspector}>
              <h3>Keep the filter when you switch layout</h3>
              <dl>
                <dt>Status</dt>
                <dd>
                  <StatusDot status="In progress" />
                  In progress
                </dd>
                <dt>Assignee</dt>
                <dd>
                  <Face person="A" />
                  Ada
                </dd>
                <dt>Label</dt>
                <dd>
                  <span className="lb">Web</span>
                </dd>
                <dt>Due</dt>
                <dd>Thursday</dd>
              </dl>
              <p>Switching from List to Board should keep the same rows, order and selection.</p>
            </div>
          </div>
        </div>
      </div>
    </Scene>
  )
}
