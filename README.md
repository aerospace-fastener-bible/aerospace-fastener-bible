# Aerospace Fastener Bible — V0.2

English-language static application. Public package contains only code and fictional demo records.
Do not commit the local technical dataset, any proprietary PDF, secrets, or confidential material.

## Upgrade GitHub Pages
Unzip this package and replace index.html, style.css, app.js, README.md, .nojekyll
at the existing repository root. Commit changes. GitHub Pages redeploys the site.
Reload (Ctrl+F5) and confirm Prototype 0.2.

## Local data
In Data & sources, select Fastener_Bible_V02_LOCAL_DATA.json in JSON dataset.
Attach only authorised local PDFs in Original PDFs. Exact filenames are required.
No local data are included in this repository package. The app does not intentionally
send imported data to a server (connect-src none). External hosting still requires
organisational authorisation; use the offline copy if not authorised.
Data and PDF selections are session-only. Reloading clears them. No account or remote
database is implemented. A local copy can be opened via index.html if browser policy permits.

## Using the database
Search by PN, standard, material or description. Filter by family, diameter or data maturity.
Record labels with brackets identify patterns or variants; they are not orderable PNs.
Use Selected fields transcribed for diameter-specific screening. Find alternatives
shows candidates with available data and identifies blocking differences. Scores are
not approval; capped at 9.9 even when implemented fields match. A220 documentary
links are displayed separately at the exact pattern level only. Check the original DM
for revision, applicability, restrictions and CRC approval where needed.
Normalized drawings are generic, not to scale, and available only for supported shapes
with documented dimensions. Open the source PDF for exact geometry and inspection criteria.
See original sources for missing data, complete specifications and limitations.

## Validation
JavaScript syntax and core comparison/import schema tested. Full browser UI test
could not run in the build environment because browser navigation was blocked.
