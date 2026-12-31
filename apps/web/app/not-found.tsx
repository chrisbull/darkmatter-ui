import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/logo'

export const metadata: Metadata = { title: 'Page not found | Darkmatter UI' }

export default function NotFound() {
  return (
    <main className="dm-container lost">
      <Logo />
      <h1>This page isn’t here.</h1>
      <p className="lead">The link may be old or mistyped.</p>
      <Link className="btn" href="/">
        Go to the home page
      </Link>
    </main>
  )
}
