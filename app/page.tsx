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
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null)
  if (hash === null) return null
  const link = parseCaseLink(hash)
  return link ? <CaseView key={link.id} id={link.id} view={link.view} /> : <Home />
}
