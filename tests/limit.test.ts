import { beforeEach, expect, test } from 'vitest'
import { allow, limited, resetLimits, trackedVisitors } from '@/lib/limit'

const start = Date.UTC(2026, 11, 27, 10, 0, 0)
const minutes = (n: number) => n * 60_000
const callTimes = (n: number, ip: string, now: number) =>
  Array.from({ length: n }, () => allow(ip, now))

beforeEach(resetLimits)

test('allows 20 calls and refuses the 21st', () => {
  expect(callTimes(20, 'a', start)).toEqual(Array(20).fill(true))
  expect(allow('a', start)).toBe(false)
})

test('one visitor reaching the limit does not stop another', () => {
  callTimes(21, 'a', start)
  expect(allow('b', start)).toBe(true)
})

test('allows calls again once the earlier ones are 10 minutes old', () => {
  callTimes(20, 'a', start)
  expect(allow('a', start + minutes(10) - 1)).toBe(false)
  expect(allow('a', start + minutes(10))).toBe(true)
})

test('refused calls do not extend the wait', () => {
  callTimes(20, 'a', start)
  callTimes(50, 'a', start + minutes(9))
  expect(allow('a', start + minutes(10))).toBe(true)
})

test('forgets visitors who have gone quiet', () => {
  for (let i = 0; i < 50; i++) allow(`visitor-${i}`, start)
  allow('late', start + minutes(10))
  expect(trackedVisitors()).toBe(1)
})

test('limited answers 429 without detail, keyed on the forwarded address', async () => {
  const from = (ip: string) =>
    new Request('http://localhost/api/match', { headers: { 'x-forwarded-for': `${ip}, 10.0.0.1` } })
  for (let i = 0; i < 20; i++) expect(limited(from('1.1.1.1'), start)).toBeNull()
  const refused = limited(from('1.1.1.1'), start)
  expect(refused?.status).toBe(429)
  expect(await refused?.json()).toEqual({ error: 'unavailable' })
  expect(limited(from('2.2.2.2'), start)).toBeNull()
})

test('each route has its own count, since one spoken line uses two', () => {
  const to = (path: string) => new Request(`http://localhost${path}`, { headers: { 'x-forwarded-for': '1.1.1.1' } })
  for (let i = 0; i < 20; i++) limited(to('/api/transcribe'), start)
  expect(limited(to('/api/transcribe'), start)?.status).toBe(429)
  expect(limited(to('/api/match'), start)).toBeNull()
})
