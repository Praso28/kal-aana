import { useLayoutEffect } from 'react'
import { useLangReady } from '@/components/Language'
import { clearReturning } from './first-paint'

/** Shows the screen once it is the right one, in the right language. */
export function useClearReturning(): void {
  const ready = useLangReady()
  useLayoutEffect(() => { if (ready) clearReturning() }, [ready])
}
