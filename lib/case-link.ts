const PREFIX = '#/case/'

export const caseLink = (id: string) => PREFIX + id

export const caseIdFrom = (hash: string) => (hash.startsWith(PREFIX) ? hash.slice(PREFIX.length) : null)
