/** Words that make a sentence sound like a rule, grouped so Hindi and Latin spellings count as the same word. */
const RULE_WORDS = [
  /\bpara(?:s|graphs?)?\b|पैरा/iu,
  /\b(?:rules?|niyam\w*)\b|नियम/iu,
  /\b(?:laws?|legal\w*|illegal\w*|kanoo?n\w*|qanoo?n\w*)\b|क़ानून|कानून/iu,
  /\b(?:sections?|clauses?|articles?|acts?|dhara\w*|anuchched\w*)\b|धारा|अनुच्छेद|अधिनियम/iu,
  /\b(?:circulars?|directions?|directives?|guidelines?|regulations?|nirdesh\w*)\b|सर्कुलर|परिपत्र|निर्देश/iu,
  /\b(?:rbi|reserve bank)\b|आरबीआई|रिज़र्व बैंक|रिजर्व बैंक|रिज़र्व बैंक/iu,
  /\b(?:ombudsman|lokpal|courts?|adalat)\b|लोकपाल|अदालत|कोर्ट/iu,
]

const DEVANAGARI_ZERO = '०'.charCodeAt(0)

/** Numbers in the text, with Devanagari digits read as ordinary ones. */
function numbersIn(text: string): string[] {
  const plain = text.replace(/[०-९]/g, d => String(d.charCodeAt(0) - DEVANAGARI_ZERO))
  return plain.match(/\d+/g) ?? []
}

/** True if the model's text has a number or a rule word that the user's own text did not. */
export function addsRuleOrNumber(written: string, original: string): boolean {
  const given = new Set(numbersIn(original))
  return numbersIn(written).some(n => !given.has(n)) ||
    RULE_WORDS.some(word => word.test(written) && !word.test(original))
}
