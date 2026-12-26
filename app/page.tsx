'use client'
import { useEffect, useSyncExternalStore } from 'react'
import { CaseView } from '@/components/CaseView'
import { Home } from '@/components/Home'
import { useHasChosenLang } from '@/components/Language'
import { Welcome } from '@/components/Welcome'
import { caseLink, parseCaseLink, parseLangLink, parseNewLink } from '@/lib/case-link'
import { openCase } from '@/lib/store'
import type { ErrandId } from '@/lib/types'
import { useClearReturning } from '@/lib/use-clear-returning'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** One page, so everything but matching and voice keeps working after the network drops. */
export default function Page() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => '')
  const chosen = useHasChosenLang()
  useClearReturning()

  const errand = parseNewLink(hash)
  if (errand) return <StartCase errand={errand} />
  const link = parseCaseLink(hash)
  if (link) return <CaseView key={link.id} id={link.id} view={link.view} />
  // The server sends both, so either visitor has something to read before the scripts arrive. app/globals.css hides one.
  if (chosen === null) return <><div className="for-new"><Welcome /></div><div className="for-returning"><Home /></div></>
  const early = parseLangLink(hash)
  return chosen && !early ? <Home /> : <Welcome early={early} onChosen={goHome} />
}

/** Drops the language link from the address, so Back and a reload don't choose it again. */
function goHome() {
  if (!window.location.hash) return
  window.history.replaceState(null, '', '/')
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

/** Opens the case, then takes this address's place so that Back returns home. */
function StartCase({ errand }: { errand: ErrandId }) {
  useEffect(() => {
    // The router remembers the page's first address and can write it back, so it has to hear about the change.
    // It listens to replaceState only once its own effects have run, after this one.
    const timer = setTimeout(() => {
      window.history.replaceState(null, '', caseLink(openCase(errand, new Date()).id, 'questions'))
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    return () => clearTimeout(timer)
  }, [errand])
  return null
}
