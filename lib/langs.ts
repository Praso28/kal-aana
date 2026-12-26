/** Every language the app speaks, in the order it offers them. `tag` is for the browser, `speech` for the voice service. */
export const LANGUAGES = [
  { id: 'hi', name: 'हिंदी', tag: 'hi', speech: 'hi-IN' },
  { id: 'hinglish', name: 'Hinglish', tag: 'hi-Latn', speech: 'hi-IN' },
  { id: 'mr', name: 'मराठी', tag: 'mr', speech: 'mr-IN' },
] as const

export type Lang = (typeof LANGUAGES)[number]['id']
/** A language whose words load only when it is chosen, so nobody waits for the ones they don't read. */
export type LoadedLang = Exclude<Lang, 'hi' | 'hinglish'>

export const findLang = (id: string | null): Lang | null => LANGUAGES.find(lang => lang.id === id)?.id ?? null
export const languageOf = (id: Lang) => LANGUAGES.find(lang => lang.id === id)!
export const isLoaded = (id: Lang): id is LoadedLang => id !== 'hi' && id !== 'hinglish'
