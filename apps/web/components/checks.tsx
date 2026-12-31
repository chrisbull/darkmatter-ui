'use client'

import { useRef, type CSSProperties } from 'react'
import { checks } from '@/lib/content'
import { span } from '@/lib/motion'
import { Scene } from './scene'
import { StatusDot } from './workspace'

const passed = { '--ok1': 1, opacity: 1 } as CSSProperties

/** The same row in every browser, size and theme. Each tile passes in turn. */
export function Checks() {
  const tiles = useRef<HTMLDivElement>(null)
  return (
    <Scene
      className="test"
      onProgress={(p, _el, still) => {
        Array.from((tiles.current?.children ?? []) as HTMLCollectionOf<HTMLElement>).forEach((tile, i) => {
          const v = still ? 1 : span(p, 0.12 + i * 0.058, 0.16 + i * 0.058)
          tile.style.setProperty('--ok1', String(v))
          tile.style.opacity = String(0.38 + 0.62 * v)
        })
      }}
    >
      <div className="pin">
        <div className="dm-container in">
          <h2>Checked twelve ways, down to the pixel.</h2>
          <div className="mx" ref={tiles}>
            {checks.map(({ browser, size, theme }) => (
              <div
                key={`${browser}-${size}-${theme}`}
                className={`ti2 ${theme}${size === 'Phone' ? ' ph2' : ''}`}
                style={passed}
              >
                <div className="mm">
                  <StatusDot status="In review" />
                  <span>Long names push the date off the row</span>
                </div>
                <p>
                  <span>{`${browser}, ${size.toLowerCase()}`}</span>
                  <b>Pass</b>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Scene>
  )
}
