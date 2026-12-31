import { blocks } from '@/lib/content'

export function Blocks() {
  return (
    <section className="pad blk lt" id="blocks">
      <div className="dm-container">
        <h2>Fourteen blocks you own.</h2>
        <p className="lead">
          A block is a whole screen or a big piece of one. It copies into your project as plain source, so you can change
          anything.
        </p>
        <ul className="bl">
          {blocks.map((block) => (
            <li key={block.name}>
              <span className="th">
                {block.shapes.map(([left, top, width, height, tone], i) => (
                  <i key={i} className={tone} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }} />
                ))}
              </span>
              <span>
                {block.name}
                <small>{block.text}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
