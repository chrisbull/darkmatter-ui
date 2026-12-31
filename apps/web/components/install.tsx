import { Fragment } from 'react'
import { installCommands } from '@/lib/content'
import { CopyButton } from './copy-button'

export function Install() {
  return (
    <section className="pad" id="install" style={{ background: '#09090a' }}>
      <div className="dm-container ins">
        <div>
          <h2>In your app with one line.</h2>
          <p className="lead">
            For React 19 and Next.js. Add a block, import the stylesheet once, and light, dark and system all work.
          </p>
        </div>
        <div className="code">
          <pre>
            {installCommands.map(({ note, command }, i) => (
              <Fragment key={command}>
                {i > 0 && '\n\n'}
                <em>{note}</em>
                {`\n${command}`}
              </Fragment>
            ))}
          </pre>
          <div>
            <CopyButton text={installCommands.map(({ command }) => command).join('\n')} />
          </div>
        </div>
      </div>
    </section>
  )
}
