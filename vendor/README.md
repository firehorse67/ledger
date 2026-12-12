# Vendored libraries

Ledger loads nothing from the internet. These third-party files are copied
unchanged from their npm packages, at pinned versions, so the app runs from
its own folder. Each folder keeps its licence.

| Folder | Package | Version | Licence | Files taken |
|---|---|---|---|---|
| `pdfjs-6.5.438/` | [pdfjs-dist](https://www.npmjs.com/package/pdfjs-dist) | 6.5.438 | Apache-2.0 (`LICENSE`; the `wasm/` decoders carry their own `LICENSE_*` files) | `build/pdf.min.mjs`, `build/pdf.worker.min.mjs`, `cmaps/`, `standard_fonts/`, `wasm/`, `iccs/` |
| `tesseract.js-7.0.0/` | [tesseract.js](https://www.npmjs.com/package/tesseract.js) | 7.0.0 | Apache-2.0 (`LICENSE.md`) | `dist/tesseract.min.js`, `dist/worker.min.js` and their `.LICENSE.txt` notices |
| `tesseract.js-core-7.0.0/` | [tesseract.js-core](https://www.npmjs.com/package/tesseract.js-core) | 7.0.0 | Apache-2.0 (`LICENSE`) | the three LSTM-only builds (plain, SIMD, relaxed SIMD); the worker picks one to suit the browser |
| `tessdata-eng-4.0.0_best_int/` | [@tesseract.js-data/eng](https://www.npmjs.com/package/@tesseract.js-data/eng) | 1.0.0 | package MIT; the trained data is from [tesseract-ocr/tessdata_best](https://github.com/tesseract-ocr/tessdata_best), Apache-2.0 (`LICENSE`) | `4.0.0_best_int/eng.traineddata.gz` |
| `fonts-5.3.1/` | [@fontsource/inter](https://www.npmjs.com/package/@fontsource/inter), [@fontsource/jetbrains-mono](https://www.npmjs.com/package/@fontsource/jetbrains-mono) | 5.3.1 | SIL OFL 1.1 (`LICENSE-*.txt`) | Latin WOFF2: Inter 400–700, JetBrains Mono 400–500; `fonts.css` is Ledger's own |

`pdf.min.mjs` and `tesseract.min.js` are byte-identical to the cdnjs and
jsDelivr copies Ledger used before; `index.html` still checks them with the
same SRI hashes.

To update one, fetch the new version with `npm pack <package>@<version>`,
replace the files listed above, update the version in the folder name, in
`index.html`, `sw.js` and this table, and recompute the SRI hash
(`openssl dgst -sha384 -binary FILE | base64`).
