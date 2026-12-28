/** Runs before first paint: turns motion on unless the visitor asked for less of it. */
export function StillScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: "if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.remove('still')",
      }}
    />
  )
}
