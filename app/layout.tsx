import type { Metadata, Viewport } from 'next'
import { Mukta, Rozha_One } from 'next/font/google'
import { KeepApp } from '@/components/KeepOffline'
import { REOPEN_ID, markReturning } from '@/lib/first-paint'
import './globals.css'

const body = Mukta({ subsets: ['latin', 'devanagari'], weight: ['400', '600', '700'], variable: '--font-body' })
const display = Rozha_One({ subsets: ['latin', 'devanagari'], weight: '400', variable: '--font-display' })

export const metadata: Metadata = {
  title: 'Kal Aana',
  description: 'Bank ka kaam jo aap taalte aa rahe hain, use poora kijiye.',
}
export const viewport: Viewport = { themeColor: '#0d5c42' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi-Latn" suppressHydrationWarning className={`${body.variable} ${display.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: markReturning }} />
        <div className="stuck" role="alert">
          <p>Page poora nahi khula.</p>
          <button className="primary" id={REOPEN_ID}>Dobara kholiye</button>
        </div>
        <main>{children}</main>
        <KeepApp />
      </body>
    </html>
  )
}
