# Company Chronicle
A one-page story of a made-up company, built from its filings (FileSure take-home).

Live link: https://company-chronicle.vercel.app/

## Run
    npm install
    npm run dev      # local
    npm test         # pipeline tests
    npm run build    # output in dist/

## How it works
filings.json → validate and normalize (dates, units) → mark duplicates → pick revisions → rules → story → UI

- `src/domain/` all calculations, no React
- `src/domain/rules.ts` one function per check; add a rule to the `RULES` list
- `src/ui/` display only

- `src/domain/read.ts` reads an uploaded file and reports errors

## Uploads
JSON up to 5 MB and 20,000 filings, read in the browser and never sent anywhere. Bad records are set aside with a reason.

## Decisions
- Records that share an ID but differ are all left out of figures.
- Two different revisions with the same date: neither is used.
- Filed figures are never changed to resolve a doubt. FY 2023-24 is flagged, not rescaled.
- Missing years are gaps, not zero.
- Growth is not quoted against a flagged or missing year.
- Raised amount is not called paid-up capital: face value is not in the data.
- Static site, no backend.

## Limitations
- The scale check needs a year on both sides, so it cannot catch a bad first or latest year.
- Screens were checked in a scripted browser, not on real phones.
- Director changes use filing dates; effective dates are not in the data.
- The ID-order check assumes filing IDs are issued in sequence.
- The JavaScript bundle is large (about 197 kB gzipped), mostly the chart library.

Built with AI assistance.
