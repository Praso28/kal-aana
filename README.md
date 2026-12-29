# Kal Aana

A phone web app for the bank errand you keep putting off. It lists your papers. When the clerk says "kal aana", you step aside, tap or say what they said, and get one polite sentence to say back, with the published RBI rule behind it. It then writes the letter, works out the follow-up date, and drafts a complaint if the date passes.

**Try it: [kal-aana-nine.vercel.app](https://kal-aana-nine.vercel.app)**

It covers six errands at commercial banks: a dormant account, a KYC update, a zero-balance account, a late parent's deposit with a registered nominee, property papers after a loan is repaid, and banking for someone who can't come to the branch.

## Sarvam products it uses

| Product | Model | What it does here | Code |
|---|---|---|---|
| Speech to text | Saaras (`saaras:v4`) | Turns what the user says into text | `lib/ai/transcribe.ts` |
| Decision model | Sarvam Prism (`sarvam-prism`) | Picks which rule card fits the clerk's words, or none | `lib/match.ts` |
| Chat model | Sarvam 105B (`sarvam-105b`) | Sorts the user's account of a branch visit into fields they can correct | `lib/ai/extract-visit.ts` |
| Text to speech | Bulbul (`bulbul:v4-flash`) | Speaks the answers. They are recorded ahead with `npm run audio` and saved in `public/audio` | `lib/ai/speak.ts` |

## Run it

You need [Node.js](https://nodejs.org) 22 (22.12 or newer), 24 or 26, and Git.

```bash
git clone https://github.com/praso28/kal-aana.git
cd kal-aana
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000 and pick a language. The app is made for phones, so a narrow window shows it best.

**It works without an API key.** The tap list, letters, dates and saved audio need no setup. Three things do need a key: voice input, matching typed words to a rule, and tidying visit notes. To turn them on:

1. Create a [Sarvam API key](https://indus.sarvam.ai/key-management) and paste it after `SARVAM_API_KEY=` in `.env`.
2. Stop the app and run `npm run dev` again.
3. Open http://localhost:3000/api/health. It should say `{"ok":true}`. `no API key is set` means the key was not read from `.env`.

Git ignores `.env`, so the key stays on your computer.

Offline use only works in the production build: run `npm run build`, then `npm start`.

## Test it

```bash
npm test                          # unit tests
npm run typecheck
npx playwright install chromium   # once, to get the test browser
npm run e2e                       # builds the app, then tests it in the browser on port 3100
```

None of these need a key.

Every rule quoted in the app lives in `data/cards.json`, and a test checks each quote word for word against the RBI text in `data/paragraphs.json`. No AI model writes a rule: one only picks which card fits, or none.

`npm run eval` scores the matcher against live lines. It needs the key.

| Lines | Right rule in top two | Correctly unsure | Wrong rule shown as certain |
|---|---|---|---|
| First 40, before tuning | 23 of 24 | 9 of 16 | 0 |
| Same 40, after tuning | 23 of 24 | 14 of 16 | 0 |
| 20 new lines for the last two errands | 11 of 12 | 8 of 8 | 0 |
| 30 new lines where no rule applies | | 26 of 30 | 0 |

## Languages

The first screen asks for a language, and the icon at the top of every screen changes it. The app works in ten Indian languages: Hindi (also written as Hinglish), Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Odia, Malayalam and Punjabi. That covers every screen, the spoken answers and the voice input.

Letters and complaints stay in English, because the bank reads them, with a summary above them in the user's language. RBI's rules are always quoted in their published English.

The translations have not been checked by a native speaker yet. To correct one, edit its file in `data/lang` (Hindi is in `data/hindi.json` and `data/spoken.json`), then run `npm run audio` if the sentence is one the app speaks.

Odia and Malayalam answers are read by a Hindi voice, because we found no voice made for those two languages.

`npm run eval:voices` checks every language except Hindi live. It speaks all 25 clerk lines, turns the speech back into text and matches it to a rule. It needs the key.

## Branches and emails

The letter can be addressed to the exact branch, picked by name, place, PIN or IFSC. The list in `public/branches` comes from the public domain [IFSC dataset](https://github.com/razorpay/ifsc), which is built from RBI's own files. It covers 37 commercial banks, split by bank and state so that a phone loads one small file. To refresh it, download `IFSC.csv` from that project's releases and run `npm run branches -- path/to/IFSC.csv`.

A complaint opens in the user's own email app, first to the branch and then to the bank's complaint office. The app sends nothing itself.

- **Branch emails** are worked out from the IFSC for SBI, PNB, Canara Bank and Union Bank only. `lib/email.ts` links the pages each bank publishes, which the pattern was checked against. For any other bank the user types the address.
- **Complaint offices** are in `data/complaint-offices.json`, each with the bank's own page.

## Before a demo

Open [`/api/health`](https://kal-aana-nine.vercel.app/api/health) on the live site. `{"ok":true}` means the API key works and has credits. Anything else gives the reason, such as `status 402` when credits run out. Every failed AI call also writes its reason to the server log, never the user's words.

## Limits

- On an iPhone, Safari deletes saved errands after 7 days without a visit. Opening the app from the Home Screen avoids this.
- It does not cover co-operative, regional rural, small finance or payments banks, or loan companies.
- A card marked "Namoona" (sample) has not yet been checked by a person. For now that is all 25 cards, so setting `NEXT_PUBLIC_RELEASE=1`, which hides unchecked cards, leaves none to show.
- Follow-up dates skip Sundays and the second and fourth Saturdays, but not bank holidays.
- A branch's address may be out of date, and its email may have changed. Both can be edited before use.
- This is not legal advice.
