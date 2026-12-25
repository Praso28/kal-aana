import { expect, test } from 'vitest'
import { applyVisit, finishCase, newCase } from '@/lib/case'
import { resumeView } from '@/lib/steps'
import type { Visit } from '@/lib/types'

const fresh = newCase('late-parent', new Date('2026-12-25'))
const visit: Visit = { date: '2026-12-25', cardId: null, heard: '', outcome: 'accepted', missing: [], papersCompleteOn: null }

test('an errand reopens on the step it had reached', () => {
  expect(resumeView(fresh)).toBe('main')
  expect(resumeView({ ...fresh, current: { cardId: 'claim-when', heard: '' } })).toBe('answer')
  expect(resumeView(applyVisit(fresh, visit))).toBe('date')
  expect(resumeView(applyVisit(fresh, { ...visit, papersCompleteOn: '2026-12-25' }))).toBe('date')
  expect(resumeView(applyVisit(fresh, { ...visit, outcome: 'papers-missing', missing: ['Photo'] }))).toBe('main')
  expect(resumeView(finishCase(applyVisit(fresh, visit)))).toBe('main')
})
