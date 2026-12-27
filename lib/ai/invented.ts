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

/** The same groups for the other scripts, so "ನಿಯಮ" added to a note counts as adding a rule. */
const RULE_WORDS_BY_SCRIPT = [
  /परिच्छेद|कलम|অনুচ্ছেদ|প্যারা|ধারা|પરિચ્છેદ|ફકરા|પેરા|કલમ|ਪੈਰਾ|ਧਾਰਾ|ଅନୁଚ୍ଛେଦ|ପାରା|ଧାରା|పేరా|సెక్షన్|ప్యారా|ಪ್ಯಾರಾ|ಸೆಕ್ಷನ್|பத்தி|பிரிவு|ഖണ്ഡിക|വകുപ്പ്|പാരാ/u,
  /धोरण|নিয়ম|নীতি|বিধি|નિયમ|નીતિ|ਨਿਯਮ|ਨੀਤੀ|ନିୟମ|ନୀତି|నియమ|నిబంధన|రూల్|విధాన|ನಿಯಮ|ನೀತಿ|ರೂಲ್|விதி|கொள்கை|ரூல்|നിയമ|ചട്ട|നയം|റൂൾ/u,
  /कायदे|আইন|কানুন|કાયદ|કાનૂન|ਕਾਨੂੰਨ|ਕਨੂੰਨ|ଆଇନ|చట్ట|ಕಾನೂನು|ಕಾಯ್ದೆ|சட்ட|നിയമപര/u,
  /सूचनापत्र|নির্দেশ|সার্কুলার|বিজ্ঞপ্তি|નિર્દેશ|પરિપત્ર|ਹਦਾਇਤ|ਸਰਕੂਲਰ|ਨਿਰਦੇਸ਼|ନିର୍ଦ୍ଦେଶ|ସର୍କୁଲାର|ఆదేశ|సర్క్యులర్|ಸುತ್ತೋಲೆ|ನಿರ್ದೇಶ|சுற்றறிக்கை|வழிகாட்டு|സർക്കുലർ|നിർദേശ|നിർദ്ദേശ/u,
  /আরবিআই|রিজার্ভ ব্যাঙ্ক|রিজার্ভ ব্যাংক|આરબીઆઈ|રિઝર્વ બેંક|ਆਰਬੀਆਈ|ਰਿਜ਼ਰਵ ਬੈਂਕ|ଆରବିଆଇ|ରିଜର୍ଭ ବ୍ୟାଙ୍କ|ఆర్‌బీఐ|ఆర్బీఐ|రిజర్వ్ బ్యాంక|ಆರ್‌ಬಿಐ|ಆರ್ಬಿಐ|ರಿಸರ್ವ್ ಬ್ಯಾಂಕ|ஆர்பிஐ|ரிசர்வ் வங்கி|ആർബിഐ|റിസർവ് ബാങ്ക/u,
  /न्यायालय|লোকপাল|আদালত|কোর্ট|ઓમ્બડ્સમેન|લોકપાલ|અદાલત|કોર્ટ|ਲੋਕਪਾਲ|ਅਦਾਲਤ|ਕੋਰਟ|ଲୋକପାଳ|ଅଦାଲତ|କୋର୍ଟ|అంబుడ్స్|కోర్టు|న్యాయస్థాన|ಒಂಬುಡ್ಸ್|ಕೋರ್ಟ್|ನ್ಯಾಯಾಲಯ|ஓம்புட்ஸ்|குறைதீர்|நீதிமன்ற|கோர்ட்|ഓംബുഡ്സ്|കോടതി/u,
  /भरपाई|ক্ষতিপূরণ|વળતર|ਮੁਆਵਜ਼|କ୍ଷତିପୂରଣ|పరిహార|ಪರಿಹಾರ|இழப்பீடு|നഷ്ടപരിഹാര/u,
]

/** Spelled-out numbers. "Ek" and "do" are left out, because they are also everyday words for "a" and "give". */
const NUMBER_WORDS = new RegExp(
  '\\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety|hundred|thousand|lakhs?|' +
  'teen|cha+r|pa+nch|chh?e|sa+t|a+th|nau|das|gya+rah|ba+rah|pandrah|bees|pachees|tees|cha+lees|pacha+s|sa+th|nabbe|sau|haza+r)\\b|' +
  // Not "आठवण" (memory) or "सातत्य" (steadiness), which are everyday Marathi words.
  '(?:तीन|चार|पाँच|पांच|सात(?!त)|आठ(?!व)|दस|पंद्रह|बीस|तीस|पचास|साठ|नब्बे|हज़ार|हजार|लाख)', 'giu')

/** The same in the other scripts. "Two" is left out here as well, because in some it is also part of common words. */
const NUMBER_WORDS_BY_SCRIPT = new RegExp(
  '(?<![\\p{L}\\p{M}])(?:(?:' +
  'पाच|सहा|दहा|पंधरा|वीस|नव्वद|शंभर|' +
  'তিন|চার|পাঁচ|ছয়|সাত|আট|দশ|পনেরো|কুড়ি|বিশ|ত্রিশ|তিরিশ|পঞ্চাশ|ষাট|নব্বই|একশো|হাজার|লাখ|' +
  'ત્રણ|ચાર|પાંચ|સાત|આઠ|દસ|પંદર|વીસ|ત્રીસ|પચાસ|સાઠ|નેવું|સો|હજાર|લાખ|' +
  'ਤਿੰਨ|ਚਾਰ|ਪੰਜ|ਛੇ|ਸੱਤ|ਅੱਠ|ਦਸ|ਪੰਦਰਾਂ|ਵੀਹ|ਤੀਹ|ਪੰਜਾਹ|ਸੱਠ|ਨੱਬੇ|ਸੌ|ਹਜ਼ਾਰ|ਲੱਖ|' +
  'ତିନି|ଚାରି|ପାଞ୍ଚ|ଛଅ|ସାତ|ଆଠ|ଦଶ|ପନ୍ଦର|କୋଡ଼ିଏ|ତିରିଶ|ପଚାଶ|ଷାଠିଏ|ନବେ|ଶହେ|ହଜାର|ଲକ୍ଷ)(?![\\p{L}\\p{M}])|' +
  // Endings join straight on to the word in these four, so only its start is checked.
  'మూడు|నాలుగు|ఐదు|ఆరు|ఏడు|ఎనిమిది|పది|పదిహేను|ఇరవై|ముప్పై|యాభై|అరవై|తొంభై|వంద|వెయ్యి|వేలు|లక్ష|' +
  'ಮೂರು|ನಾಲ್ಕು|ಐದು|ಆರು|ಏಳು|ಎಂಟು|ಹತ್ತು|ಹದಿನೈದು|ಇಪ್ಪತ್ತು|ಮೂವತ್ತು|ಐವತ್ತು|ಅರವತ್ತು|ತೊಂಬತ್ತು|ನೂರು|ಸಾವಿರ|ಲಕ್ಷ|' +
  'மூன்று|நான்கு|ஐந்து|ஆறு|ஏழு|எட்டு|பத்து|பதினைந்து|இருபது|முப்பது|ஐம்பது|அறுபது|தொண்ணூறு|நூறு|ஆயிர|லட்ச|' +
  'മൂന്ന്|നാല്|അഞ്ച്|ആറ്|ഏഴ്|എട്ട്|പത്ത്|പതിനഞ്ച്|ഇരുപത്|മുപ്പത്|അമ്പത്|അറുപത്|തൊണ്ണൂറ്|നൂറ്|ആയിര|ലക്ഷ)', 'gu')

/** Where each script's zero sits. Its other nine digits follow in order. */
const ZEROS = [...'०০੦૦୦௦౦೦൦'].map(zero => zero.charCodeAt(0))

const digitValue = (digit: string) => digit.charCodeAt(0) - ZEROS.findLast(zero => zero <= digit.charCodeAt(0))!

/** Numbers in the text, with digits of every Indian script read as ordinary ones. */
function numbersIn(text: string): string[] {
  const plain = text.replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, digit => String(digitValue(digit)))
  return [
    ...plain.match(/\d+/g) ?? [],
    ...plain.toLowerCase().match(NUMBER_WORDS) ?? [],
    ...plain.match(NUMBER_WORDS_BY_SCRIPT) ?? [],
  ]
}

/** True if the model's text has a number or a rule word that the user's own text did not. */
export function addsRuleOrNumber(written: string, original: string): boolean {
  const given = new Set(numbersIn(original))
  return numbersIn(written).some(n => !given.has(n)) ||
    [...RULE_WORDS, ...RULE_WORDS_BY_SCRIPT].some(word => word.test(written) && !word.test(original))
}
