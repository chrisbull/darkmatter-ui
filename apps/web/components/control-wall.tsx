'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { swatches, wallCommands } from '@/lib/content'

/** Working controls, drawn with this site's own CSS. The kit's packages are not used here. */
export function ControlWall() {
  const [theme, setTheme] = useState<'lt' | 'dk'>('dk')
  return (
    <section className="pad" id="controls">
      <div className="dm-container">
        <div className="wallh">
          <h2>
            Sixty-one controls.
            <br />
            Try a few.
          </h2>
          <div className="sgb" role="group" aria-label="Theme for the controls" style={{ font: '500 16px var(--ui)' }}>
            <button type="button" aria-pressed={theme === 'lt'} onClick={() => setTheme('lt')}>
              Light
            </button>
            <button type="button" aria-pressed={theme === 'dk'} onClick={() => setTheme('dk')}>
              Dark
            </button>
          </div>
        </div>
        <div className={`wall ${theme}`}>
          <SaveCell />
          <SwitchCell />
          <CalendarCell />
          <div className="ce">
            <Checkbox label="Assigned to me" initial />
            <Checkbox label="Mentions" />
            <Checkbox label="Due dates" initial />
            <h3>Checkbox</h3>
          </div>
          <ToggleGroupCell />
          <div className="ce c4 r2">
            <div className="pal">
              <p>Type a command</p>
              <ul>
                {wallCommands.map((command, i) => (
                  <li key={command.name} className={i ? undefined : 'on'}>
                    <span>{command.name}</span>
                    <kbd>{command.keys}</kbd>
                  </li>
                ))}
              </ul>
            </div>
            <h3>Command menu</h3>
          </div>
          <SliderCell />
          <div className="ce">
            <div className="otp">
              <i>4</i>
              <i>1</i>
              <i className="cu" />
              <i />
            </div>
            <h3>One-time code</h3>
          </div>
          <div className="ce c5">
            <label htmlFor="project-name" className="sr">
              Project name
            </label>
            <input type="text" id="project-name" defaultValue="Winter release" />
            <h3>Input</h3>
          </div>
          <SwatchCell />
        </div>
      </div>
    </section>
  )
}

/** The save button shows a toast for a moment. */
function SaveCell() {
  const [saved, setSaved] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function save() {
    setSaved(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaved(false), 2600)
  }

  return (
    <div className="ce c5">
      <div className="ro">
        <button type="button" className="bt p" onClick={save}>
          Save changes
        </button>
        <button type="button" className="bt">
          Cancel
        </button>
      </div>
      <div className={saved ? 'tst' : 'tst of'} aria-hidden="true">
        <span>Changes saved</span>
        <span style={{ color: 'var(--ac)', fontWeight: 500 }}>Undo</span>
      </div>
      {/* The toast is only faded out, so its text never changes. This line is what screen readers hear. */}
      <span className="sr" role="status">
        {saved ? 'Changes saved' : ''}
      </span>
      <h3>Button and toast</h3>
    </div>
  )
}

function SwitchCell() {
  const [on, setOn] = useState(true)
  return (
    <div className="ce hf">
      <button type="button" className="sw" role="switch" aria-checked={on} aria-label="Weekly summary" onClick={() => setOn(!on)} />
      <h3>Switch</h3>
    </div>
  )
}

function Checkbox({ label, initial = false }: { label: string; initial?: boolean }) {
  const [on, setOn] = useState(initial)
  return (
    <button type="button" className="ck" role="checkbox" aria-checked={on} onClick={() => setOn(!on)}>
      {label}
    </button>
  )
}

const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const days = Array.from({ length: 28 }, (_, i) => i + 1)

/** The first pick starts a range, the second ends it. An earlier day, or the same one, starts again. */
function CalendarCell() {
  const [{ start, end }, setRange] = useState<{ start: number; end?: number }>({ start: 9, end: 14 })

  function pick(day: number) {
    setRange(end || day <= start ? { start: day } : { start, end: day })
  }

  return (
    <div className="ce c4 r2">
      <div className="cal">
        {weekdays.map((name, i) => (
          <span key={i}>{name}</span>
        ))}
        {days.map((day) => {
          const edge = day === start || day === end
          const inside = end !== undefined && day > start && day < end
          return (
            <button
              type="button"
              key={day}
              className={edge ? 'en' : inside ? 'in' : ''}
              aria-pressed={edge || inside}
              onClick={() => pick(day)}
            >
              {day}
            </button>
          )
        })}
      </div>
      <h3>{end ? `February ${start} to ${end}. Date range picker` : 'Pick an end date'}</h3>
    </div>
  )
}

function ToggleGroupCell() {
  const [view, setView] = useState('Day')
  return (
    <div className="ce c5">
      <div className="sgb">
        {['Day', 'Week', 'Month'].map((name) => (
          <button type="button" key={name} aria-pressed={view === name} onClick={() => setView(name)}>
            {name}
          </button>
        ))}
      </div>
      <h3>Toggle group</h3>
    </div>
  )
}

function SliderCell() {
  const [done, setDone] = useState(64)
  return (
    <div className="ce c5">
      <label htmlFor="progress" className="sr">
        Progress
      </label>
      <input type="range" id="progress" min={0} max={100} value={done} onChange={(e) => setDone(Number(e.target.value))} />
      <div className="pg">
        <i style={{ width: `${done}%` }} />
      </div>
      <h3>{`${done}% done. Slider and progress`}</h3>
    </div>
  )
}

function SwatchCell() {
  const [picked, setPicked] = useState(swatches[0].name)
  return (
    <div className="ce">
      <div className="sw2">
        {swatches.map(({ name, color }) => (
          <button
            type="button"
            key={name}
            aria-pressed={picked === name}
            aria-label={name}
            style={{ '--c': color } as CSSProperties}
            onClick={() => setPicked(name)}
          />
        ))}
      </div>
      <h3>Color swatch picker</h3>
    </div>
  )
}
