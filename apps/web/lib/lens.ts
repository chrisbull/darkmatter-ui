import { ease, mix, span } from './motion'

/**
 * The hero's lens: a dark copy of the page clipped to a circle that follows the pointer,
 * with a grid that bends round it. Scrolling grows the circle until the page is dark.
 */
interface LensParts {
  /** The pinned box that receives the pointer. */
  stage: HTMLElement
  /** The dark layer that is clipped to the circle. */
  dark: HTMLElement
  canvas: HTMLCanvasElement
  /** The scrolling content of each layer. They always move together. */
  content: HTMLElement[]
}

/** From here on the circle covers the page, so following the pointer changes nothing. */
const COVERED = 0.62
/** How long the pointer rests before the lens starts to drift by itself, in ms. */
const REST = 2600

export function createLens({ stage, dark, canvas, content }: LensParts) {
  const cx = canvas.getContext('2d')
  // Where the lens is heading and where it is, as fractions of the window.
  let tx = 0.74
  let ty = 0.4
  let lx = 0.74
  let ly = 0.4
  let progress = 0
  let still = true
  let seen = true
  let moved = 0
  let raf = 0

  function grid(X: number, Y: number, R: number, fade: number) {
    if (!cx) return
    const W = canvas.clientWidth
    const H = canvas.clientHeight
    const k = Math.min(2, window.devicePixelRatio || 1)
    if (canvas.width !== Math.round(W * k) || canvas.height !== Math.round(H * k)) {
      canvas.width = Math.round(W * k)
      canvas.height = Math.round(H * k)
    }
    cx.setTransform(k, 0, 0, k, 0, 0)
    cx.clearRect(0, 0, W, H)
    if (fade <= 0) return
    cx.lineWidth = 1
    const gap = W < 900 ? 46 : 64
    const step = 14

    // Lines bend towards the lens, the way light bends round a heavy thing.
    const bend = (x: number, y: number): [number, number] | null => {
      const dx = x - X
      const dy = y - Y
      const d = Math.hypot(dx, dy) || 1
      if (d < R) return null
      const pull = Math.min(R * 0.62 * Math.exp(-(d - R) / (R * 1.15)), d - R)
      return [x - (dx / d) * pull, y - (dy / d) * pull]
    }

    cx.strokeStyle = `rgba(118,116,224,${(0.26 * fade).toFixed(3)})`
    for (const horizontal of [false, true]) {
      const across = horizontal ? H : W
      const along = horizontal ? W : H
      for (let a = gap / 2; a < across; a += gap) {
        let on = false
        cx.beginPath()
        for (let b = -20; b <= along + 20; b += step) {
          const q = horizontal ? bend(b, a) : bend(a, b)
          if (!q) {
            on = false
            continue
          }
          if (on) cx.lineTo(q[0], q[1])
          else cx.moveTo(q[0], q[1])
          on = true
        }
        cx.stroke()
      }
    }

    cx.strokeStyle = `rgba(118,116,224,${(0.9 * fade).toFixed(3)})`
    cx.lineWidth = 1.5
    cx.beginPath()
    cx.arc(X, Y, R, 0, 7)
    cx.stroke()
  }

  function draw() {
    const W = window.innerWidth
    const H = still ? stage.clientHeight || window.innerHeight : window.innerHeight
    const base = Math.max(96, Math.min(W, H) * (still ? 0.3 : 0.21))
    const g = ease(span(progress, 0.06, 0.6))
    const R = mix(base, Math.hypot(W, H) * 1.05, g * g)
    const X = lx * W
    const Y = ly * H
    dark.style.setProperty('--r', `${R.toFixed(1)}px`)
    dark.style.setProperty('--x', `${X.toFixed(1)}px`)
    dark.style.setProperty('--y', `${Y.toFixed(1)}px`)
    grid(X, Y, R, 1 - span(progress, 0.3, 0.55))
  }

  function tick(t: number) {
    raf = 0
    if (still || !seen) return
    if (t - moved > REST) {
      const a = t / REST
      tx = 0.6 + Math.cos(a) * 0.24
      ty = 0.42 + Math.sin(a * 1.3) * 0.18
    }
    lx += (tx - lx) * 0.07
    ly += (ty - ly) * 0.07
    draw()
    if (progress < COVERED) run()
  }

  function run() {
    if (!raf && !still && seen) raf = requestAnimationFrame(tick)
  }

  function onMove(e: PointerEvent) {
    if (e.pointerType === 'touch') return
    moved = performance.now()
    tx = e.clientX / window.innerWidth
    ty = e.clientY / window.innerHeight
    run()
  }

  stage.addEventListener('pointermove', onMove)
  const watcher = new IntersectionObserver((entries) => {
    seen = entries[entries.length - 1].isIntersecting
    if (seen) run()
  })
  watcher.observe(stage)

  return {
    /** Called by the scene: how far the hero has scrolled, and whether motion is off. */
    progress(p: number, isStill: boolean) {
      progress = p
      still = isStill
      if (still) {
        lx = 0.7
        ly = 0.42
      }
      const height = content[0].offsetHeight || 1300
      const y = still ? 0 : ease(span(p, 0.42, 0.92)) * Math.max(0, height - window.innerHeight + 60)
      for (const el of content) el.style.transform = `translateY(${(-y).toFixed(1)}px)`
      draw()
      run()
    },
    destroy() {
      cancelAnimationFrame(raf)
      raf = 0
      still = true
      watcher.disconnect()
      stage.removeEventListener('pointermove', onMove)
    },
  }
}

export type Lens = ReturnType<typeof createLens>
