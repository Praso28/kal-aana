import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { MAX_MS, Recorder, type Recording } from '@/lib/recorder'

/** A stand-in for the browser's microphone and MediaRecorder, which Node doesn't have. */
class FakeMediaRecorder {
  /** Real browsers report the end a moment after stop(). */
  static slow = false
  static supported = ['audio/webm;codecs=opus', 'audio/webm']
  static isTypeSupported = (type: string) => FakeMediaRecorder.supported.includes(type)
  state = 'inactive'
  mimeType: string
  ondataavailable: ((e: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  constructor(_stream: unknown, options: { mimeType?: string }) {
    this.mimeType = options.mimeType ?? ''
  }
  start() { this.state = 'recording' }
  stop() {
    if (this.state === 'inactive') throw new DOMException('Already stopped', 'InvalidStateError')
    this.state = 'inactive'
    this.ondataavailable?.({ data: new Blob(['sound'], { type: this.mimeType }) })
    if (FakeMediaRecorder.slow) setTimeout(() => this.onstop?.(), 50)
    else this.onstop?.()
  }
}

const track = { stop: vi.fn() }
let getUserMedia: ReturnType<typeof vi.fn>
let results: Recording[]
let recorder: Recorder

beforeEach(() => {
  vi.useFakeTimers()
  track.stop.mockClear()
  FakeMediaRecorder.slow = false
  FakeMediaRecorder.supported = ['audio/webm;codecs=opus', 'audio/webm']
  getUserMedia = vi.fn(async () => ({ getTracks: () => [track] }))
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  vi.stubGlobal('MediaRecorder', FakeMediaRecorder)
  results = []
  recorder = new Recorder(r => results.push(r))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('gives the clip when the button is released, and frees the microphone', async () => {
  await recorder.start()
  vi.advanceTimersByTime(3000)
  recorder.stop()
  expect(results).toEqual([{ kind: 'clip', audio: expect.any(Blob) }])
  expect(track.stop).toHaveBeenCalledOnce()
})

test('stops by itself at 20 seconds', async () => {
  await recorder.start()
  vi.advanceTimersByTime(MAX_MS - 1)
  expect(results).toEqual([])
  vi.advanceTimersByTime(1)
  expect(MAX_MS).toBe(20_000)
  expect(results).toMatchObject([{ kind: 'clip' }])
  recorder.stop()
  expect(results).toHaveLength(1)
})

test('uses mp4 where webm is not supported, as on an iPhone', async () => {
  FakeMediaRecorder.supported = ['audio/mp4']
  await recorder.start()
  vi.advanceTimersByTime(3000)
  recorder.stop()
  expect(results[0]).toMatchObject({ kind: 'clip', audio: { type: 'audio/mp4' } })
})

test('a tap too short to hold a sentence is not sent', async () => {
  await recorder.start()
  vi.advanceTimersByTime(200)
  recorder.stop()
  expect(results).toEqual([{ kind: 'too-short' }])
})

test('letting go while the permission prompt is open records nothing', async () => {
  let grant!: (stream: unknown) => void
  getUserMedia.mockReturnValue(new Promise(resolve => { grant = resolve }))
  const starting = recorder.start()
  recorder.stop()
  grant({ getTracks: () => [track] })
  await starting
  expect(results).toEqual([{ kind: 'too-short' }])
  expect(track.stop).toHaveBeenCalledOnce()
})

test('a blocked microphone is reported, not thrown', async () => {
  getUserMedia.mockRejectedValue(new DOMException('no', 'NotAllowedError'))
  await recorder.start()
  expect(results).toEqual([{ kind: 'blocked' }])
})

test('a browser that cannot record is reported as blocked', async () => {
  vi.stubGlobal('navigator', {})
  await recorder.start()
  expect(results).toEqual([{ kind: 'blocked' }])
})

test('cancel frees the microphone and reports nothing', async () => {
  await recorder.start()
  vi.advanceTimersByTime(3000)
  recorder.cancel()
  expect(track.stop).toHaveBeenCalledOnce()
  expect(results).toEqual([])
})

test('letting go just after the time limit still gives one clip', async () => {
  FakeMediaRecorder.slow = true
  await recorder.start()
  vi.advanceTimersByTime(MAX_MS)
  recorder.stop()
  vi.advanceTimersByTime(50)
  expect(results).toMatchObject([{ kind: 'clip' }])
})
