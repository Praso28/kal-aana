import { useEffect, useRef } from 'react'

/** When `screen` changes, starts the new screen at the top and moves focus to its heading. */
export function useHeadingFocus<T extends HTMLElement>(screen: string) {
  const container = useRef<T>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    const heading = container.current?.querySelector<HTMLElement>('h2, .say')
    if (!heading) return
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }, [screen])
  return container
}
