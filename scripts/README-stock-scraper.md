# BOSS Stock Catalog Scraper

`scripts/scrape-stock-catalogs.mjs`

> Quick start:
> ```bash
> # Dry run — prints every URL it would hit, makes zero network calls
> node scripts/scrape-stock-catalogs.mjs --dry
>
> # Full run — scrapes all four sources (takes ~30-60 min with rate limits)
> node scripts/scrape-stock-catalogs.mjs
>
> # Single source
> node scripts/scrape-stock-catalogs.mjs --source=mixkit
>
> # Smaller sample (10 entries per source)
> node scripts/scrape-stock-catalogs.mjs --limit=10
> ```

## What this script does

This is the verifier / refresher for the BOSS stock media catalog. The app
seeds `lib/media/catalog/*.ts` with representative entries (some of which may
be placeholder URLs). This script walks the public browse pages of the free
stock-media sites we use and replaces those seeds with **real, verified
direct-download URLs**.

For each source it:

1. Visits category browse pages.
2. Collects up to 100 detail-page URLs across a spread of categories.
3. Fetches each detail page.
4. Extracts: `title`, `tags`, `width`, `height`, `durationSec` (video),
   `thumbnailUrl`, `downloadUrl`, `sourceUrl`, `attribution`.
5. Writes two files per source:
   - `scripts/output/scraped-{source}.json` — raw verified entries
   - `lib/media/catalog/{source}-scraped.ts` — TypeScript array the app
     imports directly (`StockAsset[]`)

## Supported sources

| Source     | Type            | License               | Status     |
|------------|-----------------|-----------------------|------------|
| Mixkit     | Video           | Free commercial       | Supported  |
| Coverr     | Video           | Free commercial       | Supported  |
| StockSnap  | Photo           | CC0                   | Supported  |
| Reshot     | Photo           | Free commercial       | Supported  |
| Freepik    | Photo / Vector  | Attribution required  | SKIPPED    |

### Freepik

Freepik aggressively blocks direct scraping with Cloudflare + bot detection.
We intentionally do **not** scrape it from this script. Instead:

1. Keep the manual seed catalog in `lib/media/catalog/freepik-*.ts` (if any).
2. When we need real Freepik URLs, run a **Browserbase**-backed fetcher
   (separate script, uses a real headless browser + residential proxies).
3. Or, if the user has a Freepik API key, plug in a real adapter instead.

The scraper logs a `[freepik] SKIPPED` message so you know it was intentional.

## Flags

| Flag              | Description                                                    |
|-------------------|----------------------------------------------------------------|
| `--dry`           | Print planned fetches, make no network calls, write nothing    |
| `--source=NAME`   | Only scrape one source (`mixkit`, `coverr`, `stocksnap`, `reshot`) |
| `--limit=N`       | Cap per-source entries (default 100)                           |

## Output paths

```
boss-ceo-app/
  scripts/
    output/
      scraped-mixkit.json
      scraped-coverr.json
      scraped-stocksnap.json
      scraped-reshot.json
  lib/
    media/
      catalog/
        mixkit-scraped.ts
        coverr-scraped.ts
        stocksnap-scraped.ts
        reshot-scraped.ts
```

### What to commit vs ignore

- **Commit** the `lib/media/catalog/*-scraped.ts` files. These are what the
  app imports — the catalog must be reproducible in CI and on every deploy.
- **Commit** the `scripts/output/scraped-*.json` files too — they document
  the exact snapshot the TS files were generated from, and the diff is a
  useful change log when you re-scrape.
- **Do not commit** any large binary asset files. This scraper only records
  URLs; it never downloads the actual MP4s or JPGs. If you ever add a
  "download to R2" step, that output should go somewhere else entirely.

Add to `.gitignore` if you prefer not to track the raw JSON:
```
scripts/output/*.json
```

## Rate limits and etiquette

- 1 request per 2 seconds per host (simple sliding timer)
- Sends `User-Agent: BOSS-StockCatalog/1.0 (https://boss.ceo)` so site
  owners can identify and contact us
- 15-second per-request timeout
- Only fetches public browse and detail pages — no auth, no API endpoints,
  no paid tier content

A full run (4 sources x 100 entries x ~2 seconds) takes about **30-60 minutes**
depending on network conditions and the number of category pages.

## How often to re-run

**Quarterly.** Free stock sites rotate, rename, and occasionally retire assets.
Running the scraper once a quarter keeps the catalog fresh. Put it on the
calendar or wire it into a scheduled GitHub Action with a manual trigger.

Ad-hoc reasons to re-run:

- User reports a 404 on a catalog asset
- We add a new category we want to cover
- We bump the per-source limit
- Before a public launch / major demo

## Dependencies

**None.** The script uses only Node 18+ built-ins:

- `fetch` (global)
- `node:fs/promises`, `node:fs`
- `node:path`
- `node:url`

HTML parsing is done with regex — fine for the well-structured JSON-LD and
Open Graph meta tags these sites emit. If you ever need real DOM parsing,
install `htmlparser2` and swap it in, but it's not required today.

## Legal notes

Scraping the public browse pages of free-content sites for the purpose of
cataloging their own free-use content is generally permitted, **but**:

- Each site has its own Terms of Service. Read them.
- **Mixkit**, **Coverr**, **StockSnap**, and **Reshot** all publish their
  content under free-use licenses for direct use in commercial projects. We
  respect those licenses when we serve assets to users — see
  `lib/media/types.ts` for the `attribution` and `license` fields on
  `StockAsset`, and make sure the app surfaces attribution where required.
- This script only hits rate-limited public HTML pages with a clear
  User-Agent. It does not bypass paywalls, use credentials, or scrape
  anything behind a login.
- If a site owner asks us to stop, stop. Update the script to skip that
  source and note it here.

## Troubleshooting

### 403 Forbidden

Some sites will block a bare-Node fetch even with a friendly User-Agent.
Options, in order of escalation:

1. **Wait and retry.** Often a short-term rate-limit.
2. **Slow down further.** Bump `RATE_LIMIT_MS` from 2000 to 5000.
3. **Verify from a browser.** If the browse URL works for you in Chrome but
   not for the script, the site is doing JS-rendered gating. Move to a
   Browserbase-backed fetcher for that source.
4. **Skip the source.** Comment it out of the `SOURCES` map and note it
   here.

### 0 entries extracted

If the script reports `extracted 0 verified entries` for a source that used
to work, the site probably changed its HTML layout. The regex in the
per-source function needs updating. Look for:

- `extractHrefs(html, /.../)` — the detail-page URL pattern
- `metaContent(html, 'og:video')` etc. — meta tag names
- Inline `html.match(...)` patterns — `<source src>` / `download` links

Re-run with `--limit=2` and add `console.log(html.slice(0, 500))` on the
detail fetch to confirm the page shape before fixing the regex.

### Rate-limit errors (429)

Bump `RATE_LIMIT_MS` to 5000 or 10000. The script already serializes
requests per host, so 429s usually mean the site's limit is tighter than
ours.

### The script hangs

There is a 15-second per-request timeout (`REQUEST_TIMEOUT_MS`). If a host
is intermittently unresponsive, the request aborts and the script moves on
to the next URL. If the whole script hangs, `Ctrl+C` and re-run with
`--source=NAME` to isolate which source is misbehaving.

### The generated `.ts` file has TypeScript errors

The emitter builds `StockAsset` objects matching the shape in
`lib/media/types.ts`. If you change that interface, re-run the scraper and
the `.ts` files will regenerate with the new shape. If the old shape is
still in place and you see an error, it's almost certainly a missing
required field — check that the scraped entry has a non-null
`thumbnailUrl` and `downloadUrl`.

## Idempotency

Entries are sorted by `nativeId` before writing, so running the scraper
twice against the same site state produces byte-identical output. This
means the `.ts` files diff cleanly in git — you can see exactly what the
source catalog added, removed, or renamed between quarterly runs.

## Extending

To add a new source:

1. Write a `scrapeFoo(limit)` async function following the pattern of
   `scrapeMixkit`. Return an array of entry objects with the fields:
   `nativeId, title, tags, width, height, durationSec?, thumbnailUrl,
   downloadUrl, sourceUrl, attribution, license, type`.
2. Add it to the `SOURCES` map at the bottom of the script.
3. Add it to the `sourceNames` default list.
4. Re-run with `--source=foo --limit=5` to verify.
5. Add an entry to the "Supported sources" table above.

## Related files

- `lib/media/types.ts` — `StockAsset` interface
- `lib/media/stock-media.ts` — search dispatcher
- `lib/media/adapters/` — live-API adapters (Pexels, Pixabay, Unsplash)
- `lib/media/catalog/` — scraped curated catalogs (this script writes here)
