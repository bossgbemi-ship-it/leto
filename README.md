# Leto

Paste a messy email, receipt or set of notes and get JSON that passes a strict schema, or the exact reason it did not.

**[Open the live demo](https://leto-mbj.netlify.app)** (no account or API key needed)

![Leto turning a receipt into checked fields, with the source text of one field selected](docs/screenshot.png)

## How it works

```mermaid
flowchart LR
  A[Messy text] --> B[Prompt + JSON Schema<br/>generated from Zod]
  B --> C{{OpenAI, Anthropic<br/>or Gemini}}
  B -. demo mode .-> R[Recorded reply]
  C --> D[Parse JSON]
  R --> D
  D --> E{Zod schema}
  E -- valid --> F[Trace each value<br/>back to the source]
  E -- "invalid, first time" --> G[Send the exact<br/>errors back once]
  G --> C
  E -- "invalid, second time" --> H[Show the errors]
  F --> I[Copy JSON, CSV, .json]
```

There is no server. The browser talks to the provider directly.

## Engineering highlights

- **One schema, three jobs.** The Zod schema types the code, generates the JSON Schema in the prompt and validates the reply, so they cannot drift apart.
- **One repair, then stop.** A failed reply goes back with its own validation errors. A second failure is shown to the user, so a bad reply cannot start an open-ended, billable loop.
- **Evidence instead of a made-up confidence score.** Models are poor judges of their own certainty. Leto searches the source for each value, marks it "Found in text" or "Reworded, check it", and selects the matching text when you press it.
- **The demo is honest.** Demo mode replays a recorded reply, but parsing, validation, repair and tracing are the same code the live path runs. The receipt reply is wrong on purpose so you can watch the repair.
- **Your key stays with you.** It lives in `sessionStorage` and goes only to the provider you pick. The Content Security Policy in `netlify.toml` makes the browser block requests to any other host.
- **Safe CSV.** Text that a spreadsheet would run as a formula is escaped on export.

Default models are set in `src/lib/llmClient.ts` and can be changed in the key panel.

## Run it locally

```bash
git clone https://github.com/bossgbemi-ship-it/leto.git && cd leto
npm install
npm run dev
```

`npm test` runs the extraction, tracing and export tests. `npm run build` typechecks and builds.

Made by Joseph ♥
