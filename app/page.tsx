'use client'
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react'
import { CaseView } from '@/components/CaseView'
import { Home } from '@/components/Home'
import { caseLink, parseCaseLink, parseNewLink } from '@/lib/case-link'
import { clearReturning } from '@/lib/first-paint'
import { openCase } from '@/lib/store'
import type { ErrandId } from '@/lib/types'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** One page, so everything but matching and voice keeps working after the network drops. */
export default function Page() {
  // The server sends the home screen, so a first visit has something to read before the scripts arrive.
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => '')
  useLayoutEffect(clearReturning, [])

  const errand = parseNewLink(hash)
  if (errand) return <StartCase errand={errand} />
  const link = parseCaseLink(hash)
  return link ? <CaseView key={link.id} id={link.id} view={link.view} /> : <Home />
}

/** Opens the case, then takes this address's place so that Back returns home. */
function StartCase({ errand }: { errand: ErrandId }) {
  useEffect(() => window.location.replace(caseLink(openCase(errand, new Date()).id, 'questions')), [errand])
  return null
}
