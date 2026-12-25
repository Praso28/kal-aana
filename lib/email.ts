import { z } from 'zod'
import officeData from '@/data/complaint-offices.json'
import { banks } from './branch'

/**
 * How four banks form a branch's email from its IFSC. Each was checked in December 2026 against addresses the bank
 * itself publishes. Other banks either publish no pattern or none that could be checked, so they are left out.
 *   SBI     https://sbi.co.in/documents/26274/109521/17032022_SME%2BIntensive%2BBranches.pdf
 *   PNB     https://pnb.bank.in/downloadprocess.aspx?fid=IgQwbjGm0MYprlqMpJffjQ%3D%3D
 *   Canara  https://www.canarabank.bank.in/documents/d/guest/SME%20BRANCH%20DETAILS
 *   Union   https://www.unionbankofindia.bank.in/pdf/branch-accessibility-data.pdf
 */
const PATTERNS: [RegExp, (code: string) => string][] = [
  [/^SBIN00(\d{5})$/, code => `sbi.${code}@sbi.co.in`],
  // PNB drops the last two digits of a branch code when they are zeros.
  [/^PUNB0(\d{6})$/, code => `bo${code.replace(/00$/, '')}@pnb.co.in`],
  [/^CNRB00(\d{5})$/, code => `cb${code.replace(/^0/, '')}@canarabank.com`],
  [/^UBIN0(\d{6})$/, code => `ubin0${code}@unionbankofindia.bank.in`],
]

/** The address this bank's own pattern gives for a branch, or null when no pattern is known. */
export function branchEmail(ifsc: string): string | null {
  for (const [pattern, address] of PATTERNS) {
    const code = pattern.exec(ifsc)?.[1]
    if (code) return address(code)
  }
  return null
}

const Office = z.object({ bank: z.string(), email: z.email().nullable(), page: z.url() })
export type Office = z.infer<typeof Office>
const offices = Office.array().parse(officeData)

/** Where a bank takes complaints its branch did not settle, from the bank's own site. */
export function complaintOffice(bankName: string): Office | null {
  const code = banks.find(b => b.name === bankName.trim())?.code
  return offices.find(o => o.bank === code) ?? null
}

/** Opens the user's own email app with the draft filled in, or null until there is an address to send it to. */
export function mailLink(to: string, draft: string): string | null {
  if (!z.email().safeParse(to.trim()).success) return null
  const subject = /^Subject:(.*)$/m.exec(draft)?.[1].trim() ?? ''
  const body = draft.replace(/^Subject:.*\n*/m, '').replace(/\r?\n/g, '\r\n')
  return `mailto:${to.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
