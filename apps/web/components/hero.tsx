import { LensScene } from './lens-scene'
import { Logo } from './logo'
import { Workspace } from './workspace'

/** The hero's content. It is drawn twice, light and dark, and only the light one holds the h1. */
function HeroContent({ copy = false }: { copy?: boolean }) {
  const headline = 'Every screen, in light and in dark.'
  return (
    <div className="dm-container">
      <nav className="bar" aria-label={copy ? undefined : 'Main'}>
        <Logo />
        <a className="x" href="#controls">
          Controls
        </a>
        <a className="x" href="#blocks">
          Blocks
        </a>
        <a className="x" href="#keys">
          Keyboard
        </a>
        <a href="#install">Install</a>
      </nav>
      <div className="ti">
        {copy ? <div className="h1">{headline}</div> : <h1>{headline}</h1>}
        <div className="rw2">
          <p className="lead">
            A React kit for apps people use all day. 61 controls and 14 whole blocks, drawn together so they match.
          </p>
          <div className="acts">
            <a className="btn" href="#install">
              Install a block
            </a>
            <a className="btn o" href="#controls">
              Try the controls
            </a>
          </div>
        </div>
      </div>
      <Workspace />
    </div>
  )
}

export function Hero() {
  return <LensScene light={<HeroContent />} dark={<HeroContent copy />} />
}
