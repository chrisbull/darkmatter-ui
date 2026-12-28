import { clamp } from './motion'

/**
 * One scroll loop for the whole page. Each scene gets a progress from 0 to 1,
 * eased a little so a mouse wheel feels as smooth as a trackpad.
 *
 * The server renders <html class="still">: every section laid out in full with no
 * motion. A one-line script in the layout removes the class unless the visitor asked
 * for reduced motion, so the page also works with JavaScript off.
 */
export type SceneCallback = (progress: number, el: HTMLElement, still: boolean) => void

export interface SceneEntry {
  el: HTMLElement
  /** Progress to show in the still version. */
  stillAt: number
  /** Measure while the element crosses the viewport instead of while it is pinned. */
  through: boolean
  onProgress?: SceneCallback
  p: number
}

const scenes = new Set<SceneEntry>()
let still = true
let busy = false
let query: MediaQueryList | undefined

function aim({ el, through }: SceneEntry) {
  const r = el.getBoundingClientRect()
  const h = window.innerHeight
  return through ? clamp((h - r.top) / (h + r.height)) : clamp(-r.top / Math.max(1, r.height - h))
}

function paint(s: SceneEntry) {
  s.el.style.setProperty('--p', s.p.toFixed(4))
  s.onProgress?.(s.p, s.el, still)
}

function frame() {
  busy = false
  if (still) return
  let moving = false
  for (const s of scenes) {
    const target = aim(s)
    const d = target - s.p
    if (Math.abs(d) > 0.0004) {
      s.p += d * 0.2
      moving = true
      paint(s)
    } else if (s.p !== target) {
      s.p = target
      paint(s)
    }
  }
  if (moving) ask()
}

function ask() {
  if (busy) return
  busy = true
  requestAnimationFrame(frame)
}

function onResize() {
  for (const s of scenes) paint(s)
  ask()
}

function applyPreference() {
  still = query?.matches ?? false
  document.documentElement.classList.toggle('still', still)
  for (const s of scenes) {
    s.p = still ? s.stillAt : aim(s)
    paint(s)
  }
  ask()
}

export function addScene(s: SceneEntry) {
  if (scenes.size === 0) {
    query = window.matchMedia('(prefers-reduced-motion: reduce)')
    still = query.matches
    document.documentElement.classList.toggle('still', still)
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', onResize)
    query.addEventListener('change', applyPreference)
  }
  scenes.add(s)
  s.p = still ? s.stillAt : aim(s)
  paint(s)
  // A scene that sets its own height moves what comes after it, so check every position once more.
  ask()
  // Text widths and heights change when web fonts arrive, so measure again then.
  document.fonts?.ready.then(() => {
    if (!scenes.has(s)) return
    paint(s)
    ask()
  })

  return () => {
    scenes.delete(s)
    if (scenes.size === 0) {
      window.removeEventListener('scroll', ask)
      window.removeEventListener('resize', onResize)
      query?.removeEventListener('change', applyPreference)
    }
  }
}
