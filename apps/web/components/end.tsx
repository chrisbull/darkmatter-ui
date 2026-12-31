import type { CSSProperties } from 'react'
import { Scene } from './scene'

const STILL_AT = 0.28

/** The dark comes up from below as the section crosses the screen. end.css reads --p, so no callback is needed. */
export function End() {
  return (
    <>
      <Scene className="end" through stillAt={STILL_AT} style={{ '--p': STILL_AT } as CSSProperties}>
        <div className="ball" aria-hidden="true" />
        <div className="dm-container">
          <h2>Looks right with the lights off.</h2>
        </div>
      </Scene>
      <div className="dm-container ea" style={{ paddingTop: 40 }}>
        <div className="acts">
          <a className="btn" href="#install">
            Install a block
          </a>
          <a className="btn o" href="#controls">
            Try the controls
          </a>
        </div>
      </div>
    </>
  )
}
