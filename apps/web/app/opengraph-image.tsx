import { ImageResponse } from 'next/og'
import { site } from '@/lib/site'

export const alt = site.title
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const light = { back: '#f9f9fa', text: '#2e2e30', soft: '#646469' }
const dark = { back: '#121213', text: '#f1f1f2', soft: '#a5a5ab' }
/** The lens: a dark copy of the same card, seen through a circle. */
const lens = { x: 640, y: 60, size: 500 }

function Card({ colors }: { colors: typeof light }) {
  return (
    <div
      style={{
        width: size.width,
        height: size.height,
        padding: '70px 80px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: colors.back,
        color: colors.text,
      }}
    >
      <div style={{ display: 'flex', fontSize: 34, letterSpacing: -1 }}>{site.name}</div>
      <div style={{ display: 'flex', width: 1040, fontSize: 124, lineHeight: 0.98, letterSpacing: -7 }}>
        Every screen, in light and in dark.
      </div>
      <div style={{ display: 'flex', fontSize: 32, color: colors.soft }}>A React kit. 60 controls and 14 whole blocks.</div>
    </div>
  )
}

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative' }}>
        <Card colors={light} />
        <div
          style={{
            position: 'absolute',
            left: lens.x,
            top: lens.y,
            width: lens.size,
            height: lens.size,
            borderRadius: lens.size / 2,
            overflow: 'hidden',
            display: 'flex',
          }}
        >
          <div style={{ position: 'absolute', left: -lens.x, top: -lens.y, display: 'flex' }}>
            <Card colors={dark} />
          </div>
        </div>
      </div>
    ),
    size,
  )
}
