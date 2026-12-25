import { z } from 'zod'
import bankData from '@/data/banks.json'

/** The states and union territories in the branch list, by the code in its file names. */
export const states = {
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh', AS: 'Assam', BR: 'Bihar',
  CH: 'Chandigarh', CT: 'Chhattisgarh', DH: 'Dadra and Nagar Haveli and Daman and Diu', DL: 'Delhi', GA: 'Goa',
  GJ: 'Gujarat', HP: 'Himachal Pradesh', HR: 'Haryana', JH: 'Jharkhand', JK: 'Jammu and Kashmir', KA: 'Karnataka',
  KL: 'Kerala', LA: 'Ladakh', LD: 'Lakshadweep', MH: 'Maharashtra', ML: 'Meghalaya', MN: 'Manipur',
  MP: 'Madhya Pradesh', MZ: 'Mizoram', NL: 'Nagaland', OR: 'Odisha', PB: 'Punjab', PY: 'Puducherry', RJ: 'Rajasthan',
  SK: 'Sikkim', TG: 'Telangana', TN: 'Tamil Nadu', TR: 'Tripura', UP: 'Uttar Pradesh', UT: 'Uttarakhand', WB: 'West Bengal',
} as const
export type State = keyof typeof states

export const banks: { code: string; name: string; states: string[] }[] = bankData

export type Branch = { ifsc: string; name: string; place: string; address: string }

const Entries = z.array(z.tuple([z.string(), z.string(), z.string(), z.string()]))

/** One bank's branches in one state. The whole country would be too much for a phone on a weak signal. */
export async function loadBranches(bank: string, state: string): Promise<Branch[]> {
  const response = await fetch(`/branches/${bank}-${state}.json`)
  if (!response.ok) throw new Error(`No branch list for ${bank} in ${state}`)
  return Entries.parse(await response.json()).map(([ifsc, name, place, address]) => ({ ifsc, name, place, address }))
}

const words = (text: string) => text.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean)

/** Branches that hold every word typed, best first: the name itself, then the start of a name, then the place. */
export function findBranches(branches: Branch[], typed: string): Branch[] {
  const wanted = words(typed)
  if (wanted.join('').length < 2) return []
  const phrase = wanted.join(' ')
  const rank = (b: Branch) => {
    const name = words(b.name).join(' ')
    if (name === phrase || b.ifsc === phrase) return 0
    if (name.startsWith(phrase)) return 1
    if (wanted.every(word => name.includes(word))) return 2
    const place = words(b.place).join(' ')
    return wanted.every(word => name.includes(word) || place.includes(word)) ? 3 : 4
  }
  return branches
    .filter(b => {
      const text = [b.ifsc, ...words(b.name), ...words(b.place), ...words(b.address)].join(' ')
      return wanted.every(word => text.includes(word))
    })
    .map(b => ({ b, rank: rank(b) }))
    .sort((x, y) => x.rank - y.rank)
    .map(({ b }) => b)
}
