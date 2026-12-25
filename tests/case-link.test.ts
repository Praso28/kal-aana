import { expect, test } from 'vitest'
import { caseLink, newLink, parseCaseLink, parseNewLink } from '@/lib/case-link'

test('a link opens the errand on the named view', () => {
  expect(caseLink('ab-1')).toBe('#/case/ab-1')
  expect(caseLink('ab-1', 'letter')).toBe('#/case/ab-1/letter')
  expect(parseCaseLink('#/case/ab-1')).toEqual({ id: 'ab-1', view: 'main' })
  expect(parseCaseLink('#/case/ab-1/letter')).toEqual({ id: 'ab-1', view: 'letter' })
})

test('an unknown view opens the errand itself, and other hashes are not errands', () => {
  expect(parseCaseLink('#/case/ab-1/nonsense')).toEqual({ id: 'ab-1', view: 'main' })
  expect(parseCaseLink('')).toBeNull()
  expect(parseCaseLink('#/case/')).toBeNull()
})

test('a link can start a known errand, and nothing else', () => {
  expect(parseNewLink(newLink('late-parent'))).toBe('late-parent')
  expect(parseNewLink('#/new/nonsense')).toBeNull()
  expect(parseNewLink('#/case/ab-1')).toBeNull()
  expect(parseCaseLink(newLink('kyc'))).toBeNull()
})
