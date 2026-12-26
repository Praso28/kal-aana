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
  ['1234.5678.9012', '[number]'],
  ['1234/5678_9012', '[number]'],
  ['(1234) [5678]', '([number]]'],
  ['1234\u00ad5678', '[number]'],
  ['ABCDE 1234 F', '[number]'],
  ['ABCDE-1234-F', '[number]'],
  ['1234 aur 5678 aur 9012', '[number]'],
  ['1234 आणि 5678', '[number]'],
  ['1234 மற்றும் 5678', '[number]'],
  ['খাতা ১২৩৪৫৬৭৮', 'খাতা [number]'],
  ['1234x5678x9012', '[number]'],
  ['1234....5678', '[number]'],
  ['123456 aur 654321', '[number] aur [number]'],
])('masks %j', (raw, masked) => expect(redact(raw)).toBe(masked))

test.each(['200 rupaye lagenge', '15 din baad', 'para 210', '12345', 'counter 4, 2 baje', '10,000 rupaye', '200 aur 500 rupaye', '15 aur 20 din'])('keeps %j', text =>
  expect(redact(text)).toBe(text))
