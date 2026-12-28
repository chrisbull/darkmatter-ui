import type { Metadata, Viewport } from 'next'
import { Schibsted_Grotesk } from 'next/font/google'
import { StillScript } from '@/components/still-script'
import { site } from '@/lib/site'
import './base.css'
import './site.css'
import './styles/workspace.css'
import './styles/hero.css'
import './styles/board.css'
import './styles/wall.css'
import './styles/blocks.css'
import './styles/checks.css'
import './styles/keys.css'
import './styles/install.css'
import './styles/end.css'

const sans = Schibsted_Grotesk({ subsets: ['latin'], variable: '--font-schibsted' })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  openGraph: { type: 'website', url: '/', siteName: site.name, title: site.title, description: site.description },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = { themeColor: '#121213' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`still ${sans.variable}`} suppressHydrationWarning>
      <head>
        <StillScript />
      </head>
      <body className="dk">{children}</body>
    </html>
  )
}
