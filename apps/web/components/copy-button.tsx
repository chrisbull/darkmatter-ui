'use client'

import { useEffect, useRef, useState } from 'react'

const IDLE = 'Copy commands'

export function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState(IDLE)
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    let result = 'Copied'
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      result = 'Select the text to copy'
    }
    setLabel(result)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setLabel(IDLE), 1800)
  }

  return (
    <button type="button" onClick={copy}>
      {label}
    </button>
  )
}
