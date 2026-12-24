/** Words that make a sentence sound like a rule, grouped so Hindi and Latin spellings count as the same word. */
const RULE_WORDS = [
  /\bpara(?:s|graphs?)?\b|पैरा/iu,
  /\b(?:rules?|niyam\w*|ka+[iy]?[ae]?yd[ae]\w*|vidhi|norms?|polic(?:y|ies)|provisions?|pra+vdhan\w*)\b|नियम|क़ायद|कायद|विधि|नीति|प्रावधान/iu,
  /\b(?:laws?|legal\w*|illegal\w*|kanoo?n\w*|qanoo?n\w*)\b|क़ानून|कानून|संविधान|\b(?:constitution\w*|sa[mn]vidhan\w*)\b/iu,
  /\b(?:sections?|clauses?|articles?|acts?|dhara\w*|anuchched\w*)\b|धारा|अनुच्छेद|अधिनियम/iu,
  /\b(?:circulars?|directions?|directives?|notifications?|guidelines?|regulations?|nirdesh\w*)\b|सर्कुलर|परिपत्र|निर्देश|अधिसूचना/iu,
  /\b(?:r\W?b\W?i|reserve bank)\b|आरबीआई|रिज़र्व बैंक|रिजर्व बैंक|रिज़र्व बैंक/iu,
  /\b(?:ombudsman|lokpal|courts?|adalat)\b|लोकपाल|अदालत|कोर्ट/iu,
  /\b(?:consumer protection|compensation|muaa?v[ai]+[zj]a+)\b|मुआवज़|मुआवज|उपभोक्ता/iu,
]

/** Spelled-out numbers. "Ek" and "do" are left out, because they are also everyday words for "a" and "give". */
const NUMBER_WORDS = new RegExp(
  '\\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety|hundred|thousand|lakhs?|' +
  'teen|cha+r|pa+nch|chh?e|sa+t|a+th|nau|das|gya+rah|ba+rah|pandrah|bees|pachees|tees|cha+lees|pacha+s|sa+th|nabbe|sau|haza+r)\\b|' +
  '(?:तीन|चार|पाँच|पांच|सात|आठ|दस|पंद्रह|बीस|तीस|पचास|साठ|नब्बे|हज़ार|हजार|लाख)', 'giu')

const DEVANAGARI_ZERO = '०'.charCodeAt(0)

/** Numbers in the text, with Devanagari digits read as ordinary ones. */
function numbersIn(text: string): string[] {
  const plain = text.replace(/[०-९]/g, d => String(d.charCodeAt(0) - DEVANAGARI_ZERO))
  return [...plain.match(/\d+/g) ?? [], ...plain.toLowerCase().match(NUMBER_WORDS) ?? []]
}

/** True if the model's text has a number or a rule word that the user's own text did not. */
export function addsRuleOrNumber(written: string, original: string): boolean {
  const given = new Set(numbersIn(original))
  return numbersIn(written).some(n => !given.has(n)) ||
    RULE_WORDS.some(word => word.test(written) && !word.test(original))
}
