import type { Metadata, Viewport } from 'next'
import { Mukta, Rozha_One } from 'next/font/google'
import { KeepApp } from '@/components/KeepOffline'
import './globals.css'

const body = Mukta({ subsets: ['latin', 'devanagari'], weight: ['400', '600', '700'], variable: '--font-body' })
const display = Rozha_One({ subsets: ['latin', 'devanagari'], weight: '400', variable: '--font-display' })

export const metadata: Metadata = {
  title: 'Kal Aana',
  description: 'Bank ka kaam jo aap taalte aa rahe hain, use poora kijiye.',
}
export const viewport: Viewport = { themeColor: '#e9efe6' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi-Latn" className={`${body.variable} ${display.variable}`}>
      <body>
        <main>{children}</main>
        <KeepApp />
      </body>
    </html>
  )
}
