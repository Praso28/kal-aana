import { expect, test } from 'vitest'
import { redact } from '@/lib/redact'

test.each([
  ['khata 123456789012', 'khata [number]'],
  ['aadhaar 1234 5678 9012 diya', 'aadhaar [number] diya'],
  ['phone 98765-43210.', 'phone [number].'],
  ['card 1234 \u2013 5678', 'card [number]'],
  ['1234\u00a05678\u200b90', '[number]'],
  ['खाता १२३४५६७८', 'खाता [number]'],
  ['PAN abcde1234f hai', 'PAN [number] hai'],
  ['123456 aur 654321', '[number] aur [number]'],
])('masks %j', (raw, masked) => expect(redact(raw)).toBe(masked))

test.each(['200 rupaye lagenge', '15 din baad', 'para 210', '12345', 'counter 4, 2 baje'])('keeps %j', text =>
  expect(redact(text)).toBe(text))
