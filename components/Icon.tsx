import type { ErrandId } from '@/lib/types'

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  go: 'M9 5l7 7-7 7',
  tick: 'M5 12.5l4.5 4.5L19 7.5',
  play: 'M7 4.5v15l12-7.5z',
  stop: 'M6 6h12v12H6z',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
  language: 'M3 6h10M8 3.5V6M11 6c-.8 4-3.5 7-7.5 9M5.5 9c1.2 2.5 3.3 4.5 6 5.8M12 20.5l4.250-10.5 4.250 10.5M13.5 17h5.5',
  dormant: 'M5 11h14v9H5zM8 11V7.5a4 4 0 0 1 7.6-1.7M12 14.5v2',
  kyc: 'M3 5h18v14H3zM6 15.5c.6-1.8 4.4-1.8 5 0M8.5 11.8a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2M14 10h4M14 14h4',
  'zero-balance': 'M4 7h16v12H4zM4 7l11-3v3M20 11h-4.5a2 2 0 0 0 0 4H20',
  'late-parent': 'M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20v-2a5 5 0 0 1 8-4M16.5 13.5a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4M12.5 20a4 4 0 0 1 8 0',
  'property-papers': 'M3 11l9-7 9 7M5.5 9.5V20h13V9.5M10 20v-6h4v6',
  'parent-cant-come': 'M3 18V7M3 15h18v3M21 15v-2a3 3 0 0 0-3-3h-7v5M7 12.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4',
} satisfies Record<ErrandId, string> & Record<string, string>

/** Decoration only: the words beside it, or its button's label, carry the meaning. */
export function Icon({ name, size = '1.5rem' }: { name: keyof typeof PATHS; size?: string }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" style={{ width: size, height: size }} aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  )
}
