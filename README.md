# Aerospace Fastener Bible — prototype 0.1

Static website, no dependencies, no backend. All bundled records are fictional. No proprietary data or documents are included. Do not publish proprietary data or source PDFs without authorization. The noindex tag is not access control.

## Deploy on GitHub Pages
1. Create a GitHub repository (e.g. aerospace-fastener-bible).
2. Upload index.html, style.css, app.js, README.md, and .nojekyll to the root of the repository on the main branch.
3. In repository Settings > Pages, choose Deploy from a branch, main, / (root), Save.
4. Open the URL GitHub reports. The site can also be opened locally by double-clicking index.html.

## Import local records
In Data & sources, export the example JSON to see the schema, then import a JSON array with unique `pn` and `family` strings. Numeric fields must be JSON numbers (inches and lbf), unknown values null. `sourceFile` is the exact filename of a local PDF; `sourcePage` is the physical PDF page (1-based), not necessarily the printed page number. Attach the PDF with the file picker. Neither the imported dataset nor PDF is uploaded. Both are session-only. They must be reattached after a reload. Browser PDF viewer page navigation support may vary.

## Limitations
- No actual standards extracted or imported in this release. No authentication, cloud persistence, approval records or OEM substitution engine.
- Generic drawings only for selected families, not dimensionally scaled; not manufacturing drawings. No source figure extraction.
- The similarity algorithm is an initial screening heuristic; it compares equality, not engineering interchangeability. Missing fields are not matches; the displayed coverage is weighted. A score of 10 only denotes equality of implemented applicable fields, not demonstrated equivalence. Blocking difference flags require technical assessment. No aircraft-specific approval is inferred.
- For a future private multi-user deployment, add an authorized protected backend with authentication and server-side access control, and validate data and the family-specific comparison engine.
