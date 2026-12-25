import { useState } from 'react'
import type { LetterFields } from './letter'
import type { Case } from './types'

/** What the user fills in for a letter. The bank and branch are kept with the case, and the rest is never saved. */
export function useLetterFields(c: Case, onSave: (c: Case) => void) {
  const [fields, setFields] = useState<LetterFields>({
    name: '', accountEnding: '', bank: c.bank, branch: c.branch?.name ?? '', address: c.branch?.address, ifsc: c.branch?.ifsc,
  })
  function change(next: LetterFields) {
    setFields(next)
    const keep = (['bank', 'branch', 'address', 'ifsc'] as const).some(key => next[key] !== fields[key])
    if (keep) {
      onSave({ ...c, bank: next.bank ?? '', branch: { name: next.branch, address: next.address ?? '', ifsc: next.ifsc ?? '' } })
    }
  }
  return [fields, change] as const
}
