'use client'
import { useSyncExternalStore } from 'react'
import { CaseView } from '@/components/CaseView'
import { Home } from '@/components/Home'
import { parseCaseLink } from '@/lib/case-link'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** One page, so everything but matching and voice keeps working after the network drops. */
export default function Page() {
  // The server sends the home screen, so a first visit has something to read before the scripts arrive.
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => '')
  const link = parseCaseLink(hash)
  return link ? <CaseView key={link.id} id={link.id} view={link.view} /> : <Home />
}
