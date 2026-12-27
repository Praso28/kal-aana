import type { Metadata, Viewport } from 'next'
import { Anek_Bangla, Anek_Devanagari, Anek_Gujarati, Anek_Gurmukhi, Anek_Kannada, Anek_Malayalam, Anek_Odia, Anek_Tamil, Anek_Telugu } from 'next/font/google'
import { KeepApp } from '@/components/KeepOffline'
import { PageLanguage } from '@/components/Language'
import { REOPEN_ID, markReturning } from '@/lib/first-paint'
import './globals.css'

// One family draws every script, so the app keeps the same shape in each language.
const anek = Anek_Devanagari({ subsets: ['latin', 'devanagari'], variable: '--font-anek' })
// Not preloaded: the browser fetches one of these only when its letters are on the screen.
const bengali = Anek_Bangla({ subsets: ['bengali'], variable: '--font-bn', preload: false })
const telugu = Anek_Telugu({ subsets: ['telugu'], variable: '--font-te', preload: false })
const tamil = Anek_Tamil({ subsets: ['tamil'], variable: '--font-ta', preload: false })
const gujarati = Anek_Gujarati({ subsets: ['gujarati'], variable: '--font-gu', preload: false })
const kannada = Anek_Kannada({ subsets: ['kannada'], variable: '--font-kn', preload: false })
const oriya = Anek_Odia({ subsets: ['oriya'], variable: '--font-or', preload: false })
const malayalam = Anek_Malayalam({ subsets: ['malayalam'], variable: '--font-ml', preload: false })
const gurmukhi = Anek_Gurmukhi({ subsets: ['gurmukhi'], variable: '--font-pa', preload: false })
const fonts = [anek, bengali, telugu, tamil, gujarati, kannada, oriya, malayalam, gurmukhi].map(font => font.variable).join(' ')

export const metadata: Metadata = {
  title: 'Kal Aana',
  appleWebApp: { capable: true, title: 'Kal Aana' },
  description: 'बैंक का काम जो आप टालते आ रहे हैं, उसे पूरा कीजिए।',
}
export const viewport: Viewport = { themeColor: '#0d5c42' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" suppressHydrationWarning className={fonts}>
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
