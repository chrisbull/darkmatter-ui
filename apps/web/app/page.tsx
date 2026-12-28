import type { Metadata } from 'next'
import { Blocks } from '@/components/blocks'
import { Board } from '@/components/board'
import { Checks } from '@/components/checks'
import { ControlWall } from '@/components/control-wall'
import { End } from '@/components/end'
import { Footer } from '@/components/footer'
import { Hero } from '@/components/hero'
import { Install } from '@/components/install'
import { Keys } from '@/components/keys'

export const metadata: Metadata = { alternates: { canonical: '/' } }

export default function Page() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <main id="main">
        <Hero />
        <Board />
        <ControlWall />
        <Blocks />
        <Checks />
        <Keys />
        <Install />
        <End />
      </main>
      <Footer />
    </>
  )
}
