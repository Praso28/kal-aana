'use client'
import { useEffect } from 'react'
import { keepApp, keepAudio } from '@/lib/offline'
import type { Card, Case } from '@/lib/types'

// Saving is a bonus. If it fails, the open page carries on as it would without it.
const ignore = () => {}

/** Saves the app for the next visit. Off in development, where it would serve old code. */
export function KeepApp() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') keepApp().catch(ignore)
  }, [])
  return null
}

/** Asks the browser not to clear saved cases when space runs low. Only once there is a case, as some browsers ask the user. */
export function KeepCases() {
  useEffect(() => {
    navigator.storage?.persist?.().catch(ignore)
  }, [])
  return null
}

/** Saves the spoken answers this errand may need. */
export function KeepAudio({ cards, speaker }: { cards: Card[]; speaker: Case['speaker'] }) {
  const ids = cards.map(card => card.id).join()
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') keepAudio(cards, speaker).catch(ignore)
    // The ids stand in for the cards, which are a new array on every render.
  }, [ids, speaker])
  return null
}
