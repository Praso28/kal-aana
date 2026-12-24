type Lines = Record<string, { spoken: string }>

/** Names of recordings that are missing, or were made from words that have since changed. */
export function outdated(lines: Lines, recorded: Record<string, string>, exists: (name: string) => boolean): string[] {
  return Object.keys(lines).filter(name => recorded[name] !== lines[name].spoken || !exists(name))
}
