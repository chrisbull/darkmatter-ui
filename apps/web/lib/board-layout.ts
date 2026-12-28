import type { CSSProperties } from 'react'
import { boardOrder, issues } from './content'
import { ease, mix, span } from './motion'

/** Styles for one issue while it travels from a list row to a board card. */
interface CardStyles {
  card: CSSProperties
  status: CSSProperties
  id: CSSProperties
  title: CSSProperties
  label: CSSProperties
  face: CSSProperties
}

export interface BoardLayout {
  cards: CardStyles[]
  columns: CSSProperties[]
  inspector: CSSProperties
  /** Which layout the switch in the toolbar shows. */
  board: boolean
  /** Which caption is showing. */
  step: number
}

const move = (x: number, y: number) => `translate(${x}px,${y}px)`

/**
 * Where everything in the list-to-board scene sits at progress p, in a frame W by H.
 * Pure, so the server can lay out the still version with the same numbers.
 */
export function boardLayout(p: number, W: number, H: number, still: boolean): BoardLayout {
  const small = W < 560
  const columnWidth = small ? Math.max(150, W * 0.46) : (W - 20 - 3 * 10) / 4
  const rowHeight = Math.min(58, (H - 60) / 7.3)
  const cardHeight = 98
  const open = ease(span(p, 0.6, 0.72))
  const filled = boardOrder.map(() => 0)

  const cards = issues.map((issue, i): CardStyles => {
    const t = ease(span(p, 0.2 + i * 0.022, 0.42 + i * 0.022))
    const column = boardOrder.indexOf(issue.status)
    const place = filled[column]++
    const w = mix(W, columnWidth, t)
    const h = mix(rowHeight, cardHeight, t)
    const x = mix(0, 10 + column * (columnWidth + 10), t)
    const y = mix(46 + i * rowHeight, 90 + place * (cardHeight + 9), t)
    const asCard = t > 0.5
    return {
      card: {
        width: `${w.toFixed(1)}px`,
        height: `${h.toFixed(1)}px`,
        transform: move(+x.toFixed(1), +(y - Math.sin(t * Math.PI) * 14).toFixed(1)),
        borderRadius: `${(t * 9).toFixed(1)}px`,
        borderColor: t > 0.05 ? 'var(--st)' : 'var(--ln)',
        zIndex: t > 0 && t < 1 ? 3 : 1,
        background: i === 0 && open > 0.1 ? 'var(--hv)' : 'var(--pn)',
      },
      status: { transform: move(mix(16, 12, t), mix((h - 14) / 2, 13, t)) },
      id: { transform: move(mix(42, 34, t), mix((h - 18) / 2, 11, t)) },
      title: {
        whiteSpace: asCard ? 'normal' : 'nowrap',
        width: `${(asCard ? columnWidth - 26 : Math.max(60, w - (small ? 160 : 230))).toFixed(1)}px`,
        height: asCard ? '36px' : '18px',
        transform: move(mix(112, 12, t), mix((h - 18) / 2, 34, t)),
      },
      label: {
        opacity: small ? 0 : 1 - Math.sin(t * Math.PI),
        transform: move(mix(w - 110, 12, t), mix((h - 20) / 2, h - 27, t)),
      },
      face: { transform: move(mix(w - 36, w - 31, t), mix((h - 20) / 2, 9, t)) },
    }
  })

  return {
    cards,
    columns: boardOrder.map((_, i) => ({
      left: `${(12 + i * (columnWidth + 10)).toFixed(1)}px`,
      opacity: span(p, 0.34, 0.46),
    })),
    inspector: { transform: `translateX(${((1 - (still ? 0 : open)) * 104).toFixed(1)}%)` },
    board: p > 0.2,
    step: p < 0.2 ? 0 : p < 0.58 ? 1 : 2,
  }
}
