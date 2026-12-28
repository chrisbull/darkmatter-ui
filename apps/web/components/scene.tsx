'use client'

import { useEffect, useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react'
import { addScene, type SceneCallback } from '@/lib/engine'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// React already types onProgress as a media event, so leave that one out.
type Props = Omit<ComponentPropsWithoutRef<'section'>, 'onProgress'> & {
  as?: 'section' | 'div' | 'header'
  /** Runs on every frame in which this scene's progress changes, and on resize. */
  onProgress?: SceneCallback
  /** Progress to show when the visitor asks for less motion. */
  stillAt?: number
  /** Measure while crossing the viewport instead of while pinned. */
  through?: boolean
}

/** A tall section whose `.pin` child stays on screen while the page scrolls through it. */
export function Scene({ as: Tag = 'section', onProgress, stillAt = 1, through = false, className = '', ...rest }: Props) {
  const ref = useRef<HTMLElement>(null)
  const latest = useRef(onProgress)
  useIsoLayoutEffect(() => {
    latest.current = onProgress
  })
  useIsoLayoutEffect(() => {
    if (!ref.current) return
    return addScene({ el: ref.current, stillAt, through, p: 0, onProgress: (p, el, still) => latest.current?.(p, el, still) })
  }, [stillAt, through])
  return <Tag ref={ref as never} className={`scene ${className}`.trim()} {...rest} />
}
