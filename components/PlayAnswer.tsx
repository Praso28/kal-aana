'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/Icon'
import { useLang } from '@/components/Language'
import { audioUrl } from '@/lib/audio'
import { getCard } from '@/lib/rules'
import type { Case } from '@/lib/types'

type Props = { cardId: string; speaker: Case['speaker'] }

/** Plays the saved recording of a card's sentence. Shows nothing if there isn't one. */
export function PlayAnswer({ cardId, speaker }: Props) {
  const phrases = useLang()
  const { t } = phrases
  const audio = useRef<HTMLAudioElement>(null)
  const [source, setSource] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const card = getCard(cardId)
  const address = card && audioUrl(card, speaker, phrases)

  // Fetched up front, so it still plays if the signal drops inside the branch.
  useEffect(() => {
    if (!address) return
    const request = new AbortController()
    let url: string | null = null
    fetch(address, { signal: request.signal })
      .then(response => (response.ok ? response.blob() : null))
      .then(clip => {
        if (!clip || request.signal.aborted) return
        url = URL.createObjectURL(clip)
        setSource(url)
      })
      .catch(() => {})
    return () => {
      request.abort()
      if (url) URL.revokeObjectURL(url)
      setSource(null)
      setPlaying(false)
    }
  }, [address])

  function toggle() {
    const player = audio.current
    if (!player) return
    if (playing) {
      player.pause()
      player.currentTime = 0
    } else {
      player.play().catch(() => setSource(null))
    }
  }

  if (!source) return null
  return (
    <>
      <audio ref={audio} src={source} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <button className="listen" onClick={toggle}>
        <Icon name={playing ? 'stop' : 'play'} size="1.25rem" />{t(playing ? 'Rokiye' : 'Sunkar dekhiye')}
      </button>
    </>
  )
}
