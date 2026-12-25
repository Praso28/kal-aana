import { states } from './branch'

/**
 * The commercial banks the app covers, as the public IFSC list names them, and the name a letter should print.
 * Some of these banks lend their codes to co-operative and gramin banks, which the app does not cover.
 */
const BANKS: Record<string, { listed: string; name: string }> = {
  BARB: { listed: 'Bank of Baroda', name: 'Bank of Baroda' },
  BDBL: { listed: 'Bandhan Bank', name: 'Bandhan Bank' },
  BKID: { listed: 'Bank of India', name: 'Bank of India' },
  CBIN: { listed: 'Central Bank of India', name: 'Central Bank of India' },
  CIUB: { listed: 'City Union Bank', name: 'City Union Bank' },
  CNRB: { listed: 'Canara Bank', name: 'Canara Bank' },
  CSBK: { listed: 'Catholic Syrian Bank', name: 'CSB Bank' },
  DBSS: { listed: 'Development Bank of Singapore', name: 'DBS Bank' },
  DCBL: { listed: 'DCB Bank', name: 'DCB Bank' },
  DEUT: { listed: 'Deutsche Bank', name: 'Deutsche Bank' },
  DLXB: { listed: 'Dhanlaxmi Bank', name: 'Dhanlaxmi Bank' },
  FDRL: { listed: 'Federal Bank', name: 'Federal Bank' },
  HDFC: { listed: 'HDFC Bank', name: 'HDFC Bank' },
  HSBC: { listed: 'Hongkong & Shanghai Banking Corporation', name: 'HSBC' },
  IBKL: { listed: 'IDBI', name: 'IDBI Bank' },
  ICIC: { listed: 'ICICI Bank', name: 'ICICI Bank' },
  IDFB: { listed: 'IDFC FIRST Bank', name: 'IDFC FIRST Bank' },
  IDIB: { listed: 'Indian Bank', name: 'Indian Bank' },
  INDB: { listed: 'Indusind Bank', name: 'IndusInd Bank' },
  IOBA: { listed: 'Indian Overseas Bank', name: 'Indian Overseas Bank' },
  JAKA: { listed: 'Jammu and Kashmir Bank', name: 'Jammu and Kashmir Bank' },
  KARB: { listed: 'Karnataka Bank', name: 'Karnataka Bank' },
  KKBK: { listed: 'Kotak Mahindra Bank', name: 'Kotak Mahindra Bank' },
  KVBL: { listed: 'Karur Vysya Bank', name: 'Karur Vysya Bank' },
  MAHB: { listed: 'Bank of Maharashtra', name: 'Bank of Maharashtra' },
  NTBL: { listed: 'Nainital Bank', name: 'Nainital Bank' },
  PSIB: { listed: 'Punjab & Sind Bank', name: 'Punjab & Sind Bank' },
  PUNB: { listed: 'Punjab National Bank', name: 'Punjab National Bank' },
  RATN: { listed: 'RBL Bank', name: 'RBL Bank' },
  SBIN: { listed: 'State Bank of India', name: 'State Bank of India' },
  SCBL: { listed: 'Standard Chartered Bank', name: 'Standard Chartered Bank' },
  SIBL: { listed: 'South Indian Bank', name: 'South Indian Bank' },
  TMBL: { listed: 'Tamilnad Mercantile Bank', name: 'Tamilnad Mercantile Bank' },
  UBIN: { listed: 'Union Bank of India', name: 'Union Bank of India' },
  UCBA: { listed: 'UCO Bank', name: 'UCO Bank' },
  UTIB: { listed: 'Axis Bank', name: 'Axis Bank' },
  YESB: { listed: 'Yes Bank', name: 'Yes Bank' },
}

/** These banks number their own branches. A letter in the number means the code is lent to another bank. */
const NUMBERED = new Set(['HDFC', 'IBKL', 'ICIC', 'INDB', 'KKBK', 'UBIN', 'UTIB', 'YESB'])
const OTHER_KIND = /\b(CO[- ]?OP\w*|SAHAKARI|SAHKARI|NAGARIK|NAGRIK|GRAM(IN|EEN)A?|DCC|TRANSPORT)\b.*\b(BANK|BK)\b|\b(BANK|BK)\b.*\bCO[- ]?OP/

/** Offices a customer has no account at. */
const BACK_OFFICE = /^CAC\b|\b(CURR?ENCY (ADMIN\w*|CHEST)|RACPC|RASMECC+|RACC|IMPS|SERVICE BRANCH)\b/

function isAnotherBank(ifsc: string, name: string): boolean {
  return (NUMBERED.has(ifsc.slice(0, 4)) && !/^\d+$/.test(ifsc.slice(4))) || OTHER_KIND.test(name)
}

const STATE_FIXES: Record<string, string> = {
  'DADAR AND NAGAR HAVELI': 'DH', 'DAKSHIN KANNAD': 'KA', LUDHIANA: 'PB', 'MADHY PRADESH': 'MP', ODHISA: 'OR', UTTARKHAND: 'UT',
}

const tidy = (text: string) => text.replace(/\s+/g, ' ').replace(/ ,/g, ',').replace(/,(?=[^\s\d])/g, ', ').replace(/([A-Za-z])(\d{3} ?\d{3})$/, '$1 $2').replace(/^[\s,.-]+|[\s,-]+$/g, '')

export type BranchRow = { bank: string; bankName: string; state: string; entry: [ifsc: string, name: string, place: string, address: string] }

/** One line of the public list as the app keeps it, or null for a bank or state the app does not cover. */
export function branchRow(record: Record<string, string>): BranchRow | null {
  const code = record.IFSC.slice(0, 4)
  const bank = BANKS[code]
  const state = record.ISO3166.slice(3) || STATE_FIXES[record.STATE]
  const listedName = tidy(record.BRANCH.toUpperCase())
  if (!bank || record.BANK !== bank.listed || !(state in states)) return null
  if (isAnotherBank(record.IFSC, listedName) || BACK_OFFICE.test(listedName)) return null
  // The letter adds the word "branch" itself.
  const name = tidy(listedName.replace(/[\s-]+(BRANCH|BR\.?)$/, '')) || listedName
  const place = [...new Set([record.CENTRE, record.CITY, record.DISTRICT].map(part => tidy(part.toUpperCase())))]
    .filter(Boolean).join(', ')
  return { bank: code, bankName: bank.name, state, entry: [record.IFSC, name, place, tidy(record.ADDRESS)] }
}

/** Reads CSV with a heading line. Quoted fields may hold commas, line breaks and doubled quotes. */
export function readCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [[]]
  for (const [, quoted, plain, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^,"\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1)!.push(quoted?.replaceAll('""', '"') ?? plain)
    if (end !== ',') rows.push([])
  }
  const [heading, ...body] = rows.filter(row => row.length > 1 || row[0])
  const broken = body.findIndex(row => row.length !== heading.length)
  if (broken !== -1) throw new Error(`Row ${broken + 2} has ${body[broken].length} fields, not ${heading.length}`)
  return body.map(row => Object.fromEntries(heading.map((key, i) => [key, row[i]])))
}
