# Kal Aana

A phone web app for the bank errand you keep putting off. It lists your papers, and when the clerk says "kal aana", it shows one polite sentence to say back and the published RBI rule behind it.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. The tap list works without any key.

## Test it

```bash
npm test
npx playwright install chromium
npm run e2e
```

Every rule quoted in the app lives in `data/cards.json`, and a test checks each quote word for word against the RBI text in `data/paragraphs.json`.

This is not legal advice.
