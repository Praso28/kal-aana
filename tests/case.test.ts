import { beforeEach, expect, test, vi } from 'vitest'
import { answerChecks, applyVisit, finishCase, newCase, reopenCase, toggleTask } from '@/lib/case'
import { deleteCase, loadCases, openCase, saveCase } from '@/lib/store'
import type { Visit } from '@/lib/types'

const now = new Date('2026-12-25T10:00:00+05:30')
const visit = (v: Partial<Visit>): Visit => ({
  date: '2026-12-25', cardId: null, heard: '', outcome: 'refused', missing: [], papersCompleteOn: null, ...v,
})

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  })
})

test('a new case starts with the papers for its errand', () => {
  const c = newCase('late-parent', now)
  expect(c.tasks.map(t => t.id)).toEqual(['claim-form', 'death-certificate', 'nominee-id'])
  expect(c).toMatchObject({ v: 1, status: 'open', bankType: 'unknown', visits: [], due: null })
  expect(newCase('late-parent', now).id).not.toBe(c.id)
})

test('missing papers become tasks and leave no due date', () => {
  const c = applyVisit(newCase('late-parent', now), visit({ outcome: 'papers-missing', missing: ['Photo', 'Cancelled cheque'] }))
  expect(c.tasks.filter(t => !t.done).map(t => t.label)).toEqual(expect.arrayContaining(['Photo', 'Cancelled cheque']))
  expect(c.due).toBeNull()
  expect(c.visits).toHaveLength(1)
})

test('the same missing paper is not added twice', () => {
  const once = applyVisit(newCase('kyc', now), visit({ outcome: 'papers-missing', missing: ['Photo'] }))
  const twice = applyVisit(once, visit({ outcome: 'papers-missing', missing: ['Photo'] }))
  expect(twice.tasks.filter(t => t.label === 'Photo')).toHaveLength(1)
})

test('an accepted KYC update stays open, because the bank has only taken the papers', () => {
  expect(applyVisit(newCase('kyc', now), visit({ outcome: 'accepted' }))).toMatchObject({
    status: 'open', due: { date: '2027-01-01', kind: 'suggested' },
  })
})

test('finishing a case clears its date, and a new visit opens it again', () => {
  const done = finishCase(applyVisit(newCase('kyc', now), visit({ outcome: 'accepted' })))
  expect(done).toMatchObject({ status: 'done', due: null })
  expect(applyVisit(done, visit({ outcome: 'refused' })).status).toBe('open')
})

test('opening a finished case again brings its date back', () => {
  const asked = applyVisit(newCase('kyc', now), visit({ outcome: 'refused' }))
  expect(reopenCase(finishCase(asked))).toEqual(asked)
})

test('changing an answer works the date out again', () => {
  const asked = answerChecks(newCase('zero-balance', now), 'commercial', { convertExisting: 'yes' })
  const confirmed = applyVisit(asked, visit({ outcome: 'accepted', papersCompleteOn: '2026-12-25' }))
  expect(confirmed.due?.kind).toBe('rbi')
  expect(answerChecks(confirmed, 'commercial', { convertExisting: 'no' }).due?.kind).toBe('suggested')
})

test('an accepted claim stays open, because the bank still has to pay', () => {
  expect(applyVisit(newCase('late-parent', now), visit({ outcome: 'accepted' })).status).toBe('open')
})

test('confirmed papers start the clock, and a paper the bank asks for later stops it', () => {
  const confirmed = applyVisit(newCase('late-parent', now), visit({ outcome: 'accepted', papersCompleteOn: '2026-12-25' }))
  expect(confirmed.due).toMatchObject({ date: '2027-01-09', kind: 'rbi' })
  expect(applyVisit(confirmed, visit({ outcome: 'papers-missing', missing: ['Photo'] })).due).toBeNull()
})

test('a dormant account without KYC papers gains a KYC task until they are ready', () => {
  const without = answerChecks(newCase('dormant', now), 'commercial', { kycPapers: 'no' })
  expect(without.tasks[0]).toMatchObject({ id: 'do-kyc', done: false })
  expect(answerChecks(without, 'commercial', { kycPapers: 'yes' }).tasks.some(t => t.id === 'do-kyc')).toBe(false)
})

test('ticking a paper changes only that paper', () => {
  const c = toggleTask(newCase('late-parent', now), 'claim-form')
  expect(c.tasks.map(t => t.done)).toEqual([true, false, false])
})

test('a saved case is read back, and saving again replaces it', () => {
  const c = newCase('kyc', now)
  saveCase(c)
  saveCase({ ...c, bank: 'SBI' })
  expect(loadCases()).toEqual([{ ...c, bank: 'SBI' }])
})

test.each(['{broken', '{"a":1}', '[{"v":0,"id":"old"}]'])('unreadable storage %s gives a clean list', raw => {
  localStorage.setItem('kal-aana', raw)
  expect(loadCases()).toEqual([])
})

test('having the KYC papers ready lets a dormant case go on', () => {
  const stuck = answerChecks(newCase('dormant', now), 'commercial', { twoYearsNoUse: 'yes', freeze: 'no', kycPapers: 'no' })
  const ready = toggleTask(stuck, 'do-kyc')
  expect(ready.answers.kycPapers).toBe('yes')
  expect(ready.tasks.some(t => t.id === 'do-kyc')).toBe(false)
})

test('opening an errand twice without answering reuses the same case', () => {
  const first = openCase('kyc', now)
  expect(openCase('kyc', now).id).toBe(first.id)
  saveCase(answerChecks(first, 'commercial', { isDormant: 'no' }))
  expect(openCase('kyc', now).id).not.toBe(first.id)
  expect(loadCases()).toHaveLength(2)
})

test('a deleted case is gone and the others stay', () => {
  const [a, b] = [openCase('kyc', now), openCase('dormant', now)]
  deleteCase(a.id)
  expect(loadCases().map(c => c.id)).toEqual([b.id])
})

test('a case for an errand this build lacks is skipped', () => {
  const c = newCase('kyc', now)
  localStorage.setItem('kal-aana', JSON.stringify([{ ...c, errand: 'passport' }, c]))
  expect(loadCases().map(x => x.id)).toEqual([c.id])
})
