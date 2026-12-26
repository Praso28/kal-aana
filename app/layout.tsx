import type { Metadata, Viewport } from 'next'
import { Anek_Devanagari } from 'next/font/google'
import { KeepApp } from '@/components/KeepOffline'
import { PageLanguage } from '@/components/Language'
import { REOPEN_ID, markReturning } from '@/lib/first-paint'
import './globals.css'

// One family draws both scripts, so Hindi and Hinglish keep the same shape on screen.
const anek = Anek_Devanagari({ subsets: ['latin', 'devanagari'], variable: '--font-anek' })

export const metadata: Metadata = {
  title: 'Kal Aana',
  appleWebApp: { capable: true, title: 'Kal Aana' },
  description: 'बैंक का काम जो आप टालते आ रहे हैं, उसे पूरा कीजिए।',
}
export const viewport: Viewport = { themeColor: '#0d5c42' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" suppressHydrationWarning className={anek.variable}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: markReturning }} />
        <div className="stuck" role="alert">
          <p>पेज पूरा नहीं खुला।</p>
          <p lang="en">The page didn’t open fully.</p>
          <button className="primary" id={REOPEN_ID}>दोबारा खोलिए · Reopen</button>
        </div>
        <main>{children}</main>
        <PageLanguage />
        <KeepApp />
      </body>
    </html>
  )
}
