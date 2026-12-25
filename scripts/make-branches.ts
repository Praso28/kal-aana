/**
 * Makes public/branches and data/banks.json from the public IFSC list, which is built from RBI's NEFT and RTGS files.
 * Get IFSC.csv from https://github.com/razorpay/ifsc/releases, then:
 *   npm run branches -- path/to/IFSC.csv
 */
import { readFileSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { branchRow, readCsv, type BranchRow } from '../lib/branch-source'

const path = process.argv[2]
if (!path) throw new Error('Give the path to IFSC.csv')

const folder = new URL('../public/branches/', import.meta.url)
const files = new Map<string, BranchRow['entry'][]>()
const banks = new Map<string, { code: string; name: string; states: Set<string> }>()

for (const record of readCsv(readFileSync(path, 'utf8'))) {
  const row = branchRow(record)
  if (!row) continue
  const file = `${row.bank}-${row.state}`
  files.set(file, [...(files.get(file) ?? []), row.entry])
  const bank = banks.get(row.bank) ?? { code: row.bank, name: row.bankName, states: new Set() }
  bank.states.add(row.state)
  banks.set(row.bank, bank)
}

// An error page or the wrong file must not wipe the list that is already there.
if (files.size === 0) throw new Error(`No branches found in ${path}`)
await rm(folder, { recursive: true, force: true })
await mkdir(folder, { recursive: true })
for (const [name, entries] of files) {
  const lines = entries.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(entry => JSON.stringify(entry))
  await writeFile(new URL(`${name}.json`, folder), `[\n${lines.join(',\n')}\n]\n`)
}
const list = [...banks.values()]
  .sort((a, b) => a.name.localeCompare(b.name))
  .map(bank => JSON.stringify({ ...bank, states: [...bank.states].sort() }))
await writeFile(new URL('../data/banks.json', import.meta.url), `[\n  ${list.join(',\n  ')}\n]\n`)
console.log(`${[...files.values()].flat().length} branches of ${banks.size} banks in ${files.size} files`)
