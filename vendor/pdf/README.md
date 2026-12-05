# Mozilla PDF.js

ChdTex stages `pdfjs-dist@6.5.438` in the build using the upstream NPM tarball SHA-512. No CDN requests are made by the PDF preview. See upstream source at https://github.com/mozilla/pdf.js and the Apache 2.0 LICENSE included in the staged runtime. Set the worker URL to the version-matched local file. ChdTex passes the locally compiled PDF as bytes; it does not load arbitrary remote PDF URLs.

SyncTeX is produced by pdfTeX within the existing BusyTeX worker. ChdTex parses the uncompressed v1 records independently and only links to project filenames. It navigates body text/formulas with SyncTeX locations; figures defined in TeX macros, generated content, rotated/cropped pages, and preamble lines may have no precise source location. The normal PDF viewer remains available.
