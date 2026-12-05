# ChdTex browser OCR vendor bundle

Run `node tools/fetch-ocr.mjs` before the static build. The script retrieves
four exact npm release tarballs, verifies pinned SHA-512 integrity before
reading selected entries, and verifies SHA-256 of each runtime file. Compiled
assets in `runtime/` are generated rather than source to maintain by hand.

| Runtime | Version | Upstream |
| --- | --- | --- |
| Tesseract.js browser client and worker | 6.0.1 | [naptha/tesseract.js](https://github.com/naptha/tesseract.js/tree/v6.0.1) |
| Embedded non-SIMD, LSTM WebAssembly core | 6.0.0 | [naptha/tesseract.js-core](https://github.com/naptha/tesseract.js-core/tree/v6.0.0) |
| `vie`, `eng` quantized Best models | npm wrappers 1.0.0, data directory `4.0.0_best_int` | [naptha/tessdata](https://github.com/naptha/tessdata), [tesseract-ocr/tessdata_best](https://github.com/tesseract-ocr/tessdata_best) |

The engine, core, and model repository publish Apache-2.0 license texts. The
model npm wrapper metadata declares MIT; the trained-data distributor repository
itself includes Apache-2.0. Included NOTICE files accompany third-party code
already bundled by the Tesseract.js upstream build. The OCR user interface is
original ChdTex code.

At runtime the browser lazily downloads its own JavaScript, Worker, WASM and
model files from the same origin, up to 8,504,439 bytes before HTTP compression.
No API key or model server is required. A chosen image is decoded in the local
browser, normalized into a PNG Blob and passed only to this Worker. The worker
is closed after each job. Model caching, when browser storage permits it, is
local to the browser; the module does not store chosen images. Do not confuse
this with Math OCR: it yields plain editable text, not structural LaTeX,
and results should be reviewed before insertion.

Local browser QA: with a Chromium executable and Puppeteer available:

```sh
CHD_BROWSER=/path/to/chromium CHD_PUPPETEER=/path/to/puppeteer-core \
  node --test tests/ocr.test.mjs
```
