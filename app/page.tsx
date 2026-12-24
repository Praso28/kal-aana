'use client'
import { useSyncExternalStore } from 'react'
import { CaseView } from '@/components/CaseView'
import { Home } from '@/components/Home'
import { caseIdFrom } from '@/lib/case-link'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** One page, so everything but matching and voice keeps working after the network drops. */
export default function Page() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null)
  if (hash === null) return null
  const id = caseIdFrom(hash)
  return id ? <CaseView key={id} id={id} /> : <Home />
}
