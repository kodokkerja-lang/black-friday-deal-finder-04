# DealHound v4 — Black Friday 2026, every deal checked

A static deal finder: real Black Friday deals across 5 stores
(Amazon, Walmart, Target, Best Buy, Kohl's), each re-checked on
Saturday 28 November 2026 against its store and its price history.
True lows and strong deals only — routine sales were cut from the
list entirely, not dressed up.

## What changed since v3

- **Compact cover** (design-review finding #1): the 1440x900 cover now
  shows two full rows of deal cards — slimmer masthead and stats,
  a one-line lede, denser cards with the reason clamped to one line.
- **Phone stats strip** (design-review finding #2): the four stats stay
  on one row at phone widths instead of wrapping.
- **Fresh board**: every v3 deal was re-checked on the morning of
  28 Nov 2026; all 77 were still live at the same price, so none were
  dropped. Three verdicts were corrected on the fresh evidence
  (MacBook Air M5 down to strong, Beats Studio Pro at Walmart and
  Cuisinart air fryer oven up to true-low), one price moved down
  (DualSense $54.99 → $54), and three new Black Friday weekend deals
  were added — 80 deals in total: 39 true lows, 41 strong, 0 routine.
  See METHOD.md for the full drop/add list.

## How it works

- `app/index.html` — the shell (masthead, footer, script tags).
- `app/data.js` — the deals: id, title, store, category, sale price,
  usual price, store link, verdict, one-line reason, check time,
  source, and a `history` field with the price-history receipt behind
  the verdict. Some deals also carry `alsoAt`, the same product at one
  other named store, for comparison.
- `app/views.js` — turns the data into HTML (board + one page per deal).
- `app/app.js` — routing (`#/` board, `#/deal/<id>` detail), search,
  store/category/discount/verdict filters, sorting. Default sort is
  "Best deals first": true lows first, then the biggest discount.
- `app/style.css` — all styling, no web fonts, no images, no network.
- `main.ts` — the entry builder: copies the site and the screenshots
  into the output directory and writes `dossier.json`. It refuses a
  build with fewer than 10 deals, a deal without a `history` field, a
  malformed `alsoAt`, or a screenshot over the 256 KiB cap.
- `serve.ts` — local server for testing and screenshots.

## Run it

```sh
node serve.ts
# open http://127.0.0.1:8080/
```

## Build it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Verdict rules

- **True low** — the current price is at, or within 5% above, the
  lowest ever recorded, or a trusted roundup calls it an all-time or
  best-ever low.
- **Strong deal** — a real cut: the current price sits below 85% of
  the tracked average, or 30%+ off list with a fresh Black Friday drop.
- **Routine sale** — under 30% with no low-price evidence, or a price
  that shows up in sales all year. None of these are listed.

`METHOD.md` has the full method, the drop list, and what changed
since the previous board.
