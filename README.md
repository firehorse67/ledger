<p align="center">
  <img src="screenshot.png" alt="Ledger — local PDF to Markdown / JSON converter" />
</p>

# Ledger — PDF to Markdown / JSON Conversion

A local-only, browser-based tool that converts Australian utility bills, payslips, council rates notices and receipts — as PDFs or phone photos — into clean Markdown notes and/or JSON files with structured YAML front-matter, ready to interrogate with AI.

For general PDFs (reports, letters, transcripts, long documents) use [pdftext](https://github.com/firehorse67/pdftext), which has the fuller text reconstruction, tables, chunking and batch tools. Ledger stays focused on pulling the key figures out of household paperwork.

**Nothing is uploaded. Everything runs in your browser.**

Use it at **[ledger.goreyapps.com](https://ledger.goreyapps.com)**, or run your own copy.

> **Your files never leave your device.** The hosted site only delivers the app; your documents are read in your browser and never uploaded. The hosted site counts visits with Google Tag Manager (`GTM-T686C64L`, loaded by `analytics.js`), which never sees your documents; your own copy loads nothing from the internet.
>
> **For sensitive documents, run Ledger on your own computer.** Payslips, bills and rates notices are sensitive, and a copy served from your own machine doesn't depend on anyone else's server. See [Run it locally](#run-it-locally).
>
> **Check the figures.** Fields are extracted automatically and can be wrong; check them against the original before relying on them.
>
> **Provided as-is** under the [MIT licence](LICENSE), without warranty.

---

## What it does

Drop a PDF or photo onto the page and Ledger reconstructs the text as clean Markdown. For recognised document types it also extracts the key fields into a labelled front-matter header. It outputs two formats:

- **Markdown (`.md`)** — for Obsidian, Apple Notes, or any Markdown-based workflow
- **JSON (`.json`)** — structured for direct import into notes apps that store content in a database, with a compact summary line positioned so AI assistants can read all key figures within their per-note preview limit
- **Ledger** handles the extraction step only — AI querying happens with your AI assistant of choice, using the structured output as its source material

---

## Supported document types

Auto-detected by keyword scoring, or set manually with the type buttons:

| Type | Extracted fields |
|---|---|
| **Utility bill** | Provider, account, meter ID (NMI/MIRN/serial), period, usage with unit (kWh/MJ/kL), avg daily usage, amount due, due date |
| **Payslip** | Employer, pay period, pay date, gross, tax, super guarantee, salary sacrifice super, net, YTD gross |
| **Rates notice** | Council, assessment number, financial year, capital improved value, rateable value, amount due, due date |
| **Receipt or tax invoice** | Merchant, ABN, date, total, GST, payment method (EFTPOS, card type, cash, Apple/Google Pay) |

If auto-detect can't confidently match one of these types, it falls back to a generic document (date + amount) and suggests pdftext. Structured-type detection is tuned for Australian providers, councils, and terminology (NMI, PAYG, SG, kilolitre, etc.).

---

## Output formatting

Two ways of laying out the reconstructed text:

- **Preserve original layout (default for documents read from a native text layer)** — keeps column spacing so tabular figures line up
- **Flowing paragraphs (always used for photos and OCR'd PDFs)** — wrapped lines are merged back into paragraphs

The "Preserve original layout" toggle controls this for native-text PDFs. Photos and OCR'd documents always use flowing paragraphs, because column-padding logic collapses word spacing on OCR output. The JSON export always uses flowing paragraphs.

---

## Run it locally

For sensitive documents, run your own copy rather than the hosted site. Ledger is a folder of static files: `index.html`, `sw.js`, the icons and `vendor/` (the bundled PDF.js, Tesseract.js OCR engine, English OCR data and fonts). It loads nothing from the internet, so once you have the folder it works offline.

**1. Get the folder.** Either `git clone https://github.com/firehorse67/ledger.git`, or on GitHub choose **Code → Download ZIP** and unzip it. Keep the files together; `vendor/` must sit beside `index.html`.

**2. Serve it on your own machine.** Open a terminal in the folder and start a local web server bound to `127.0.0.1`, so only your computer can reach it. Python 3 is the simplest.

Linux (Python 3 is usually already installed):

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Windows (install Python 3 from [python.org](https://www.python.org/downloads/) or the Microsoft Store if `py` isn't found), in PowerShell or Command Prompt:

```bat
py -m http.server 8000 --bind 127.0.0.1
```

**3. Open <http://127.0.0.1:8000/>** in your browser. Leave the terminal open while you use Ledger; press Ctrl+C there to stop the server.

After the first visit the browser keeps a cached copy, and can install Ledger as an app (use the **Install App** button at the top of the page, which appears when the browser offers it, or the install icon in the address bar). The server still needs to be running to load it, but nothing leaves your computer either way.

**Why not just double-click `index.html`?** Pages opened as `file://` have no web origin, so Chrome and Edge refuse to load the bundled PDF.js module and the OCR workers from disk, and service workers (offline support and app install) only work over `http://`. Some browsers may partly work from a file, but the local server is the reliable way.

### Using it

1. Drop or choose a PDF, or a photo of a receipt or bill (JPG, PNG, WebP; HEIC in Safari). You can also paste a screenshot with Ctrl+V / Cmd+V
2. Pick a type if auto-detect guesses wrong
3. Review and correct the extracted fields
4. Download `.md`, `.json`, or copy the Markdown to clipboard

---

## Features

- **100% local & private** — PDF.js runs entirely in-browser; no file or document text is ever uploaded or sent anywhere.
- **Sensitive document security** — ideal for processing confidential documents (utility bills, payslips, rates notices, receipts) with full client-side privacy guarantees.
- **Auto-detection** — weighted keyword scoring identifies document type
- **Readable reconstruction** — wrapped lines are rejoined into paragraphs for prose, with an optional layout-preserving mode for tabular documents
- **Heading detection** — font size metadata promotes section headers to Markdown `##`
- **Text normalisation** — ligatures (`ﬁ→fi`), smart quotes, en/em dashes, non-breaking spaces cleaned automatically
- **Photos and scanned PDFs** — photos, and PDFs with no text layer, are read with Tesseract.js, loaded on demand. Photos, and scanned pages that read poorly (mean word confidence under 80%), get a second read on a sharpened, adaptively thresholded copy and the better read is kept, which helps with faded thermal receipts and uneven phone lighting. Sideways and upside-down pages are turned automatically. Results carry an "OCR'd" badge with the confidence score, since accuracy is lower than a native text layer
- **Password-protected PDFs** — encrypted payslips and statements are unlocked locally; the password is typed into the page, used only by PDF.js in memory, and never stored
- **Editable front-matter** — review and correct any field before export; add custom fields
- **Learns each supplier's layout** — when you correct a field (or add one, such as an order number) and export, Ledger notes the label printed beside that value and saves it for that supplier, keyed by ABN and name. The next document from the same supplier fills those fields automatically, marked "learned". Rules live only in this browser's local storage; "Forget" in the field panel clears a supplier
- **Best-guess flags** — values that came from a last-resort rule (an unlabelled date, the first name-like line, one of several differing totals) get a dashed outline and a "best guess" tag, so you know what to check first
- **GST check for receipts** — the GST field shows what 1/11 of the total would be, and flags a GST figure larger than that
- **JSON export** — summary line placed at the top of note content so AI assistants see all key figures within their context preview window
- **Fully local** — PDF.js, Tesseract.js, the English OCR data and the fonts are bundled in `vendor/`, and a Content-Security-Policy stops the page contacting any other host
- **Installable** — from the hosted site or your own `http://127.0.0.1` copy, it's an installable PWA with offline support after first load

---

## Modifications from LiteDoc

This tool began as a fork of [LiteDoc](https://github.com/0xovo/LiteDoc) by [0xovo](https://github.com/0xovo) and has been substantially modified:

- **Domain-specific extraction** — heuristic field extraction for Australian utility bills, payslips, council rates notices and receipts, with weighted keyword detection and regex patterns tuned to local providers and terminology
- **JSON export** — structured output for notes apps with a compact summary line optimised for AI context windows
- **Material Design 3 UI** — restyled with Inter + JetBrains Mono, MD3 tonal colour system, pill buttons, underline tabs, and tonal surface hierarchy; warm editorial aesthetic replaced with a clean productivity-tool look
- **Paragraph reconstruction** — wrapped lines are merged back into flowing paragraphs so prose and transcripts read naturally, with a layout-preserving mode retained for tabular documents
- **Font size–based heading detection** — items significantly above the page median font size are promoted to `##` headings
- **Word-level OCR** — the Tesseract.js path reads photos directly and rasterises PDF pages one at a time, retries low-confidence pages on an adaptive-threshold variant, recognises word by word, and rebuilds line/paragraph structure from word bounding boxes; the worker is recycled periodically to keep memory in check
- **Text normalisation pass** — ligature and encoding artefact cleanup applied to every extracted text item
- **Separate super fields** — super guarantee and salary sacrifice are extracted into distinct fields with correctly prioritised label matching
- **Installable PWA shell** — icons and a service worker (`sw.js`) that pre-caches the app shell and the bundled libraries for offline use

---

## Dependencies (bundled in `vendor/`, no install)

Pinned versions, copied unchanged from npm with their licence files; [vendor/README.md](vendor/README.md) lists exactly what was taken and how to update it.

- [PDF.js](https://mozilla.github.io/pdf.js/) 6.5.438 — PDF parsing (Mozilla, Apache 2.0)
- [PDF.js data files](https://www.npmjs.com/package/pdfjs-dist) — image decoders (JPEG 2000, JBIG2), character maps and standard fonts, loaded only when a PDF needs them
- [Tesseract.js](https://tesseract.projectnaptha.com/) 7.0.0 with tesseract.js-core 7.0.0 and English `best_int` data — OCR, loaded only for photos and scanned PDFs (Apache 2.0)
- [Inter](https://rsms.me/inter/) — UI font (SIL Open Font Licence)
- [JetBrains Mono](https://www.jetbrains.com/legalforms/fonts/) — monospace font (SIL Open Font Licence)

---

## Hosting

The public site is a Cloudflare Worker that serves this repository's `main` branch as static files, with no build step. `wrangler.jsonc` holds its settings, `.assetsignore` keeps non-app files (READMEs, tests, config) off the site, and `_headers` sets the security and caching headers. A local server ignores all three.

---

## Tests

The extraction and learning rules have regression tests, using invented receipts. With Node installed (no packages needed):

```bash
node --test tests/*.test.mjs
```

---

## Notes

- Field extraction is heuristic — always review the front-matter before trusting numbers
- Learned layouts are stored per browser, so each machine (and each browser) learns separately; clearing site data clears them
- Photos and scanned (image-only) PDFs are read via on-demand OCR, which is noticeably slower and less accurate than a native text layer — double-check every field, especially names and figures
- For difficult historical or handwritten scans, a vision-capable AI model reading a page image will usually out-read the built-in OCR; Ledger's OCR is a convenient local fallback, not a specialist handwriting engine
- Tuned for Australian documents; results will vary for non-AU formats
- The original PDF remains your legal record — the extracted note is a working copy for search and AI queries
