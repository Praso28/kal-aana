import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { banks, findBranches, loadBranches, states, type Branch } from '@/lib/branch'
import { branchRow, readCsv } from '@/lib/branch-source'

const record = (overrides: Record<string, string> = {}) => ({
  BANK: 'State Bank of India', IFSC: 'SBIN0099999', BRANCH: 'TEST NAGAR BRANCH', CENTRE: 'SIKAR', CITY: 'SIKAR',
  DISTRICT: 'SIKAR', STATE: 'RAJASTHAN', ISO3166: 'IN-RJ', ADDRESS: ' STATION  ROAD,SIKAR,332001 ', ...overrides,
})

describe('reading the public list', () => {
  test('keeps commas, quotes and line breaks inside a quoted field', () => {
    expect(readCsv('A,B,C\r\n1,"x, ""y""\nz",\r\n2,,3\r\n')).toEqual([
      { A: '1', B: 'x, "y"\nz', C: '' }, { A: '2', B: '', C: '3' },
    ])
  })
  test('stops at a row it cannot read rather than losing a branch', () =>
    expect(() => readCsv('A,B\n\n1,2\n1,2,3\n')).toThrow('"1,2,3" has 3 fields, not 2'))
  test('tidies a branch and drops the word the letter adds', () =>
    expect(branchRow(record())).toEqual({
      bank: 'SBIN', bankName: 'State Bank of India', state: 'RJ',
      entry: ['SBIN0099999', 'TEST NAGAR', 'SIKAR', 'STATION ROAD, SIKAR,332001'],
    }))
  test('fixes a misspelt state that has no code', () =>
    expect(branchRow(record({ STATE: 'ODHISA', ISO3166: '' }))?.state).toBe('OR'))

  const lent: [string, Record<string, string>][] = [
    ['a gramin bank under a commercial code', { BANK: 'Arunachal Pradesh Rural Bank' }],
    ['a co-operative bank named only in the branch', { BANK: 'IDBI', IFSC: 'IBKL0103904', BRANCH: 'THE BELLARY DISTRICT CENTRAL CO OPERATIVE BANK LTD' }],
    ['a lent code with letters in its number', { BANK: 'Union Bank of India', IFSC: 'UBIN0CG5501', BRANCH: 'APGB KUNDURU' }],
    ['a bank the app does not cover', { BANK: 'Abhyudaya Co-operative Bank', IFSC: 'ABHY0065002' }],
  ]
  test.each(lent)('leaves out %s', (_, overrides) => expect(branchRow(record(overrides))).toBeNull())
  test.each(['CURRENCY ADMINISTRATION CELL, SIKAR', 'CAC SIKAR', 'RACPC SIKAR', 'VAPI SERVICE BRANCH'])(
    'leaves out %s, where nobody has an account', BRANCH => expect(branchRow(record({ BRANCH }))).toBeNull())
  test('separates a PIN run into the town', () =>
    expect(branchRow(record({ ADDRESS: 'STATION ROAD, SIKAR332001' }))?.entry[3]).toBe('STATION ROAD, SIKAR 332001'))
  test('keeps a branch in a place named after a co-operative', () =>
    expect(branchRow(record({ BRANCH: 'CO-OP COLONY BOKARO' }))).not.toBeNull())
})

describe('the saved list', () => {
  test('has a file for every bank and state offered, and no others', () => {
    const offered = banks.flatMap(b => b.states.map(state => `${b.code}-${state}.json`))
    expect(readdirSync('public/branches').sort()).toEqual(offered.sort())
    expect(banks.flatMap(b => b.states).filter(state => !(state in states))).toEqual([])
  })
  test('gives every branch its own bank, a name and an address', () => {
    for (const file of readdirSync('public/branches')) {
      const entries: string[][] = JSON.parse(readFileSync(`public/branches/${file}`, 'utf8'))
      const wrong = entries.filter(([ifsc, name, , address]) => !ifsc.startsWith(file.slice(0, 4)) || !name || !address)
      expect(wrong, file).toEqual([])
    }
  })
})

describe('finding a branch', () => {
  const branch = (ifsc: string, name: string, place: string, address: string): Branch => ({ ifsc, name, place, address })
  const list = [
    branch('SBIN0000001', 'FATEHPUR', 'SIKAR', 'MAIN BAZAR, SIKAR 332301'),
    branch('SBIN0000002', 'SIKAR INDUSTRIAL AREA', 'SIKAR', 'RIICO, 332001'),
    branch('SBIN0000003', 'SIKAR', 'SIKAR', 'STATION ROAD, 332001'),
    branch('SBIN0000004', 'M.G. ROAD', 'JAIPUR', 'JAIPUR'),
  ]
  const names = (typed: string) => findBranches(list, typed).map(b => b.name)

  test('puts the branch with that very name first', () =>
    expect(names('sikar')).toEqual(['SIKAR', 'SIKAR INDUSTRIAL AREA', 'FATEHPUR']))
  test('finds by IFSC, PIN and words in any order', () => {
    expect(names('sbin0000003')).toEqual(['SIKAR'])
    expect(names('332301')).toEqual(['FATEHPUR'])
    expect(names('area sikar')).toEqual(['SIKAR INDUSTRIAL AREA'])
    expect(names('m.g. road')).toEqual(['M.G. ROAD'])
  })
  test('waits for two letters', () => {
    expect(names('s')).toEqual([])
    expect(names(' - ')).toEqual([])
  })
})

describe('loading a list', () => {
  afterEach(() => vi.unstubAllGlobals())
  test('names each part of a branch', async () => {
    vi.stubGlobal('fetch', async () => Response.json([['SBIN0099999', 'TEST', 'SIKAR', 'ROAD']]))
    expect(await loadBranches('SBIN', 'RJ')).toEqual([{ ifsc: 'SBIN0099999', name: 'TEST', place: 'SIKAR', address: 'ROAD' }])
  })
  test('fails on a missing or damaged list', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 404 }))
    await expect(loadBranches('SBIN', 'RJ')).rejects.toThrow()
    vi.stubGlobal('fetch', async () => Response.json([['SBIN0099999']]))
    await expect(loadBranches('SBIN', 'RJ')).rejects.toThrow()
  })
})
