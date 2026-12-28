'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { createLens, type Lens } from '@/lib/lens'
import { Scene } from './scene'

/** Two identical layers, light and dark. The dark one shows only through the lens. */
export function LensScene({ light, dark }: { light: ReactNode; dark: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null)
  const darkLayer = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const lightContent = useRef<HTMLDivElement>(null)
  const darkContent = useRef<HTMLDivElement>(null)
  const lens = useRef<Lens>(null)
  // The scene reports its first progress before the lens exists, so keep it.
  const latest = useRef({ p: 0, still: true })

  useLayoutEffect(() => {
    if (!stage.current || !darkLayer.current || !canvas.current || !lightContent.current || !darkContent.current) return
    const created = createLens({
      stage: stage.current,
      dark: darkLayer.current,
      canvas: canvas.current,
      content: [lightContent.current, darkContent.current],
    })
    lens.current = created
    created.progress(latest.current.p, latest.current.still)
    return () => {
      lens.current = null
      created.destroy()
    }
  }, [])

  return (
    <Scene
      className="lens"
      id="top"
      aria-label="Introduction"
      stillAt={0}
      onProgress={(p, _el, still) => {
        latest.current = { p, still }
        lens.current?.progress(p, still)
      }}
    >
      <div className="pin" ref={stage}>
        <div className="layer lt">
          <div className="mv" ref={lightContent}>
            {light}
          </div>
        </div>
        <div className="layer dk" ref={darkLayer} aria-hidden="true" inert>
          <div className="mv" ref={darkContent}>
            {dark}
          </div>
        </div>
        <canvas ref={canvas} aria-hidden="true" />
      </div>
    </Scene>
  )
}
