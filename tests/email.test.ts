import { describe, expect, test } from 'vitest'
import { branchEmail, complaintOffice, mailLink } from '@/lib/email'

// Every address here is one the bank itself publishes. lib/email.ts links the pages.
test.each([
  ['SBIN0000805', 'sbi.00805@sbi.co.in'],
  ['SBIN0061250', 'sbi.61250@sbi.co.in'],
  ['PUNB0055300', 'bo0553@pnb.co.in'],
  ['PUNB0024720', 'bo024720@pnb.co.in'],
  ['PUNB0009000', 'bo0090@pnb.co.in'],
  ['CNRB0000348', 'cb0348@canarabank.com'],
  ['CNRB0004961', 'cb4961@canarabank.com'],
  ['CNRB0013167', 'cb13167@canarabank.com'],
  ['UBIN0934992', 'ubin0934992@unionbankofindia.bank.in'],
])('%s has the address its bank publishes', (ifsc, email) => expect(branchEmail(ifsc)).toBe(email))

test('no address is made up for other banks, special codes or no code', () => {
  for (const ifsc of ['HDFC0000001', 'BARB0SIKARX', 'SBIN0RRARGB', 'SBIN00CARDS', 'UBIN0CG5501', '']) {
    expect(branchEmail(ifsc)).toBeNull()
  }
})

test("a complaint office is the bank's own, and unknown for other banks", () => {
  expect(complaintOffice('Canara Bank')?.email).toBe('hocss1@canarabank.com')
  expect(complaintOffice('HDFC Bank')).toMatchObject({ email: null, page: expect.stringContaining('hdfc.bank.in') })
  expect(complaintOffice('Example Bank')).toBeNull()
  expect(complaintOffice('')).toBeNull()
})

describe('the email link', () => {
  const draft = 'To: The Branch Manager\n\nSubject: Complaint & request\n\nRs 200? Yes + more'
  test('moves the subject out of the body and keeps every character', () => {
    const link = new URL(mailLink(' a@example.com ', draft)!)
    expect(link.pathname).toBe('a@example.com')
    expect(link.search).not.toContain('+')
    expect(link.searchParams.get('subject')).toBe('Complaint & request')
    expect(link.searchParams.get('body')).toBe('To: The Branch Manager\r\n\r\nRs 200? Yes + more')
  })
  test('leaves no empty subject line in the body', () =>
    expect(new URL(mailLink('a@example.com', 'Subject: \n\nHello')!).searchParams.get('body')).toBe('Hello'))
  test('needs one real address', () => {
    for (const to of ['', 'branch', 'a@example.com?bcc=b@example.com', 'a@example.com,b@example.com']) {
      expect(mailLink(to, draft)).toBeNull()
    }
  })
})
