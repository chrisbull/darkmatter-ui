'use client'

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { commands, toggleSidebar } from '@/lib/content'
import { Workspace } from './workspace'

/** Matches the width in keys.css where the sidebar starts hidden. */
const PHONE = 900

/** Two real shortcuts: [ hides the sidebar, and Cmd or Ctrl with K opens the command menu. */
export function Keys() {
  // Phones start with the sidebar hidden and wide screens with it shown, so each has its own switch.
  const [collapsed, setCollapsed] = useState(false)
  const [openOnPhone, setOpenOnPhone] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const workspace = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  /** Where focus was when the menu opened. */
  const opener = useRef<Element>(null)
  const wasOpen = useRef(false)

  const typed = query.trim().toLowerCase()
  const matches = commands.filter((command) => command.name.toLowerCase().includes(typed))

  function toggle() {
    if (window.innerWidth <= PHONE) setOpenOnPhone((v) => !v)
    else setCollapsed((v) => !v)
  }

  function showMenu(open: boolean) {
    if (open === menuOpen) return
    if (open) {
      opener.current = document.activeElement
      setQuery('')
    }
    setMenuOpen(open)
  }

  useLayoutEffect(() => {
    if (menuOpen === wasOpen.current) return
    wasOpen.current = menuOpen
    if (menuOpen) {
      const box = workspace.current
      const top = box?.getBoundingClientRect().top ?? 0
      if (top < 0 || top > window.innerHeight * 0.6) box?.scrollIntoView({ block: 'center' })
      input.current?.focus({ preventScroll: true })
    } else if (opener.current instanceof HTMLElement) {
      opener.current.focus({ preventScroll: true })
    }
  }, [menuOpen])

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault()
      showMenu(!menuOpen)
    } else if (e.key === 'Escape') {
      showMenu(false)
    } else if (e.key === '[') {
      // Ctrl with Alt is AltGr, which some keyboards need to type a bracket.
      const shortcut = e.metaKey || (e.ctrlKey && !e.altKey)
      const typing = e.target instanceof Element && e.target.matches('input, textarea')
      if (!shortcut && !typing) toggle()
    }
  })

  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKeyDown(e)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return (
    <section className="pad keys" id="keys">
      <div className="dm-container">
        <div className="two">
          <h2>Your hands stay on the keys.</h2>
          <div>
            <p className="lead" style={{ marginBottom: 18 }}>
              These two work on this page. Go ahead.
            </p>
            <div className="acts">
              <button type="button" className="bt" onClick={toggle}>
                <kbd>[</kbd>Sidebar
              </button>
              <button type="button" className="bt" onClick={() => showMenu(!menuOpen)}>
                <kbd>⌘ K</kbd>Command menu
              </button>
            </div>
          </div>
        </div>
        <Workspace
          ref={workspace}
          className={openOnPhone ? 'op' : ''}
          style={collapsed ? ({ '--sb': '8px' } as CSSProperties) : undefined}
          onClick={(e) => {
            if (!menu.current?.contains(e.target as Node)) showMenu(false)
          }}
        >
          <div className="cp" ref={menu} hidden={!menuOpen}>
            <label className="sr" htmlFor="command-search">
              Search commands
            </label>
            <input
              ref={input}
              id="command-search"
              placeholder="Type a command"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || matches[0]?.name !== toggleSidebar) return
                showMenu(false)
                toggle()
              }}
            />
            <ul>
              {matches.map((command, i) => (
                <li key={command.name} className={i ? undefined : 'on'}>
                  <span>{command.name}</span>
                  <kbd>{command.keys}</kbd>
                </li>
              ))}
              {matches.length === 0 && <li className="em">Nothing matches. Try “inbox”.</li>}
            </ul>
          </div>
        </Workspace>
      </div>
    </section>
  )
}
