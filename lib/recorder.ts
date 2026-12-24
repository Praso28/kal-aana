export const MAX_MS = 20_000
const MIN_MS = 500
const TYPES = ['audio/webm;codecs=opus', 'audio/mp4']

export type Recording = { kind: 'clip'; audio: Blob } | { kind: 'too-short' } | { kind: 'blocked' }

type Take = { stream?: MediaStream; media?: MediaRecorder; startedAt?: number; timer?: ReturnType<typeof setTimeout> }

/** Records one short clip at a time in memory. Every start ends in exactly one result, unless cancelled. */
export class Recorder {
  private take: Take | null = null

  constructor(private readonly onResult: (result: Recording) => void) {}

  async start(): Promise<void> {
    if (this.take) return
    const take: Take = {}
    this.take = take
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      take.stream = stream
      if (this.take !== take) return release(take)
      this.record(take, stream)
    } catch {
      if (this.take === take) this.finish(take, { kind: 'blocked' })
    }
  }

  stop(): void {
    const take = this.take
    if (!take) return
    // Already stopping: the clip arrives in onstop.
    if (take.media?.state === 'inactive') return
    if (take.media && take.startedAt !== undefined && Date.now() - take.startedAt >= MIN_MS) take.media.stop()
    else this.finish(take, { kind: 'too-short' })
  }

  cancel(): void {
    const take = this.take
    this.take = null
    if (take) release(take)
  }

  private record(take: Take, stream: MediaStream): void {
    const mimeType = TYPES.find(type => MediaRecorder.isTypeSupported(type))
    const media = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 })
    const parts: Blob[] = []
    media.ondataavailable = event => parts.push(event.data)
    media.onstop = () => {
      if (this.take === take) this.finish(take, { kind: 'clip', audio: new Blob(parts, { type: media.mimeType }) })
    }
    media.start()
    take.media = media
    take.startedAt = Date.now()
    take.timer = setTimeout(() => this.stop(), MAX_MS)
  }

  private finish(take: Take, result: Recording): void {
    this.take = null
    release(take)
    this.onResult(result)
  }
}

function release(take: Take): void {
  clearTimeout(take.timer)
  if (take.media?.state === 'recording') take.media.stop()
  take.stream?.getTracks().forEach(track => track.stop())
}
