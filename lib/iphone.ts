type Device = Pick<Navigator, 'userAgent' | 'maxTouchPoints'> & { standalone?: boolean }

/**
 * True in a browser on an iPhone or iPad, where a site's saved data is deleted after 7 days without a visit.
 * An app opened from the Home Screen is exempt: https://webkit.org/tracking-prevention/
 */
export function mayLoseCases({ userAgent, maxTouchPoints, standalone }: Device): boolean {
  // An iPad says it is a Mac, but no Mac has a touch screen.
  const isApple = /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1)
  return isApple && !standalone
}
