'use client'
import { useLayoutEffect, useState } from 'react'
import { useLang } from '@/components/Language'
import { mayLoseCases } from '@/lib/iphone'

/** Home Screen apps keep their own storage, so someone with cases in Safari is told to stay there. */
export function IphoneHint({ returning }: { returning: boolean }) {
  const { t } = useLang()
  const [shown, setShown] = useState(false)
  useLayoutEffect(() => setShown(mayLoseCases(navigator)), [])
  if (!shown) return null
  return (
    <p className="warn">
      {t(returning
        ? 'iPhone par 7 din na kholne par Safari aapke kaam mita sakta hai. Har hafte ek baar kholiye, aur date calendar mein jodiye. Home Screen wali app mein ye kaam nahi dikhenge.'
        : 'iPhone par ye app Home Screen se kholiye. Safari mein 7 din na kholne par aapke kaam mit sakte hain. Share dabaiye, phir Add to Home Screen chuniye.')}
    </p>
  )
}
