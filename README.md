# Kal Aana

A phone web app for the bank errand you keep putting off. It lists your papers. When the clerk says "kal aana", you step aside, tap or say what they said, and get one polite sentence to say back, with the published RBI rule behind it. It then writes the letter, works out the follow-up date, and drafts a complaint if the date passes.

It covers four errands at commercial banks: a dormant account, a KYC update, a zero-balance account, and a late parent's deposit with a registered nominee.

## Run it

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000. The tap list, letters, dates and saved audio work without a key. Add `SARVAM_API_KEY` to `.env` for voice, matching typed words, and tidying visit notes.

## Test it

```bash
npm test
npx playwright install chromium
npm run e2e
```

Every rule quoted in the app lives in `data/cards.json`, and a test checks each quote word for word against the RBI text in `data/paragraphs.json`. No AI model writes a rule: one only picks which card fits, or none.

`npm run eval` scores the matcher against live lines. It needs the key.

| Lines | Right rule in top two | Correctly unsure | Wrong rule shown as certain |
|---|---|---|---|
| First 40, before tuning | 23 of 24 | 9 of 16 | 0 |
| Same 40, after tuning | 23 of 24 | 14 of 16 | 0 |
| 20 new lines where no rule applies | | 18 of 20 | 0 |

## Limits

- It does not cover co-operative, regional rural, small finance or payments banks, or loan companies.
- A card marked "Sample, not checked" has not yet been checked by a person. Setting `NEXT_PUBLIC_RELEASE=1` hides those cards.
- Follow-up dates skip Sundays and the second and fourth Saturdays, but not bank holidays.
- This is not legal advice.
