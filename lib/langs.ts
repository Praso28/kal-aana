/** Every language the app speaks, in the order it offers them. `tag` is for the browser, `speech` for the voice service. */
export const LANGUAGES = [
  { id: 'hi', name: 'हिंदी', tag: 'hi', speech: 'hi-IN' },
  { id: 'hinglish', name: 'Hinglish', tag: 'hi-Latn', speech: 'hi-IN' },
  { id: 'bn', name: 'বাংলা', tag: 'bn', speech: 'bn-IN' },
  { id: 'mr', name: 'मराठी', tag: 'mr', speech: 'mr-IN' },
  { id: 'te', name: 'తెలుగు', tag: 'te', speech: 'te-IN' },
  { id: 'ta', name: 'தமிழ்', tag: 'ta', speech: 'ta-IN' },
  { id: 'gu', name: 'ગુજરાતી', tag: 'gu', speech: 'gu-IN' },
  { id: 'kn', name: 'ಕನ್ನಡ', tag: 'kn', speech: 'kn-IN' },
  { id: 'or', name: 'ଓଡ଼ିଆ', tag: 'or', speech: 'od-IN' },
  { id: 'ml', name: 'മലയാളം', tag: 'ml', speech: 'ml-IN' },
  { id: 'pa', name: 'ਪੰਜਾਬੀ', tag: 'pa', speech: 'pa-IN' },
] as const

export type Lang = (typeof LANGUAGES)[number]['id']
/** A language whose words load only when it is chosen, so nobody waits for the ones they don't read. */
export type LoadedLang = Exclude<Lang, 'hi' | 'hinglish'>

export const findLang = (id: string | null): Lang | null => LANGUAGES.find(lang => lang.id === id)?.id ?? null
export const languageOf = (id: Lang) => LANGUAGES.find(lang => lang.id === id)!
export const isLoaded = (id: Lang): id is LoadedLang => id !== 'hi' && id !== 'hinglish'
