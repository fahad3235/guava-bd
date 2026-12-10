# Guava Guide Bangladesh — Peyara Guide

An offline, bilingual (EN / বাংলা) single-page web app about the guava
(peyara) in Bangladesh: varieties, a ripeness checker, a kitchen
calculator, home recipes, a quiz, and a price notebook. No internet
needed — all data lives in the page, all user data stays in localStorage.

## Problem

Guava is one of Bangladesh's most familiar fruits — the star of the
Bhimruli floating market and a homestead staple — but the reliable facts
about it (which variety is which, when it is in season, what 100 g
actually contains, what the floating market really sells) are scattered
across yearbooks, herbarium pages and newspaper reports. This app puts
the verified facts in one place, in English and Bangla, and adds the
practical tools a buyer and a cook need: pick a ripe one, work out what
it is worth in food, cook with it, and remember what you paid.

## Features

- **Guide** — what a guava is; 6 verified facts with sources; the main
  growing districts (Jhalokati, Pirojpur, Barishal); planting time
  (May–September, BAMIS) and best growing temperature (23–28 °C);
  production figures from BBS and DAE (with an explicit note that the
  two sources disagree); an 11-row USDA nutrition table per 100 g; and a
  Bhimruli floating-market panel (about 200 years old, Asharh–Bhadra
  season, ~10,000 maunds a day, 9 am–noon, ~7,000 orchards in 30
  villages). The hero badge is date-aware: "In season now" in
  June–September, "Off-season" otherwise.
- **Varieties** — all 10 verified varieties (Kazi Peyara / BARI Peyara-1,
  BARI Peyara-2, BARI Peyara-3, BAU Peyara-1 Misti, BAU Peyara-2 Ranga,
  BAU Peyara-4 Apple, BAU Peyara-6 Jelly, Swarupkathi, Thai Golden-8,
  Deshi Peyara) with EN/BN names, flesh colour, origin, fruit weight and
  notes; EN/BN search plus Flesh (White / Pink-red) and Origin
  (BARI / BAU / Local / Thai) filters; favourites persisted.
- **Ripeness Checker** — 5 checks (skin colour, gentle squeeze,
  fragrance, weight for its size, skin condition), each with per-check
  guidance and scored 0–2, for a total of 0–10 across 5 verdict bands:
  Unripe (0–2), Almost ripe (3–4), Perfect now (5–6), Eat today (7–8),
  Too far — compost (9–10).
- **Kitchen** — servings calculator for 1–24 guavas at the stated
  ~55 g-per-fruit assumption (total weight, energy, vitamin C, fibre,
  potassium); price notebook with manual, calendar-validated dates,
  per-kg and per-piece math (per-piece uses the same 55 g assumption),
  totals and average — user-entered prices only, nothing pre-filled.
- **Recipes** — 6 author's-own recipes (Peyara Bhorta, Peyara Chutney,
  Peyara Jelly, Peyara Sorbot, Peyara Salad, Peyara Achar), serving
  scaler 2/4/6/8, Quick/Longer filter, favourites.
- **Quiz** — 8 questions drawn only from the verified facts in this
  guide, shuffled options, explanations citing the fact, best score
  persisted.
- **My Peyara** — favourites, notes, JSON export / strict import /
  typed-DELETE erase.
- **Global** — EN/বাংলা toggle persisted in localStorage, Bengali digits
  in Bangla mode, localStorage only, zero network requests, responsive
  including 390 px mobile, empty/loading/error states, input validation
  everywhere.

## Stack

Vanilla HTML + CSS + JavaScript. No frameworks, no build step, no
network requests. Tests run on plain Node (`node --test`-style assert
runner) and raw CDP against headless Chromium over `file://`.

## Prerequisites

- Any modern browser (for the app).
- Node.js 18+ (for the unit tests).
- A headless Chromium binary (for the smoke test; defaults to the cached
  Playwright `headless_shell`, override with `CHROME=/path/to/chrome`).

## Install

No install step. Clone or download, then open `index.html` in a browser,
or serve the folder with any static server:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Dev commands

```sh
node tests/test.js            # unit tests (16 checks, 750 assertions)
node tests/smoke.js 1280 900  # headless-Chrome smoke, desktop
node tests/smoke.js 390 844   # headless-Chrome smoke, mobile
```

## Testing

- `tests/test.js` — 16 unit checks, 750 assertions: ripeness scoring
  bands, servings math (1 fruit = 55 g = 37 kcal cross-check), price
  notebook math + date validation, quiz answer checking, i18n key
  completeness (every EN key has a BN key), variety data integrity
  (10 varieties, required fields), season logic, recipe scaling,
  import validation. All pass.
- `tests/smoke.js` — 62 headless-Chrome checks at 1280×900 and 62 at
  390×844: 0 console/page errors, all 7 tabs render, EN/BN toggle,
  Bengali digits, 0 non-file:// network requests, no horizontal
  overflow. All pass. Full counts in `tests/RESULTS.md`.
- Bengali text in every `.js` file is stored as `\uXXXX` escapes only
  (pure-ASCII sources); verified with `grep -P '[^\x00-\x7F]'`.

## Deployment

Static site — publish by copying the folder to any static host. For
GitHub Pages: push the files to a public repo's `main` branch, enable
Pages (main branch, root), and the site serves from `index.html`.

## Limitations

- Production figures differ by source: BBS Yearbook 2025 reports
  266,405 tonnes for 2024–25 while DAE estimates about 6.64 lakh
  tonnes. The app shows both and says so; it does not pick a winner.
- No prices are shipped: the price notebook is empty until the user
  enters their own. Per-piece prices assume ~55 g per fruit (USDA).
- Fruit weights are shown as "Not stated" for five varieties where the
  sources used give no weight; only the weights the sources state are
  shown (Kazi ~500 g, BARI-2 ~400 g, BARI-3 ~180 g, BAU-2 300–600 g,
  Deshi small).
- The BAU Peyara-4 (Apple) flesh tag is White, the commonly described
  colour; the sources used do not state its flesh colour explicitly.
- Recipes are the author's own home-cooking instructions, not a
  cookbook or a tested nutritional claim.
- No harvest-timing figure is shown: no verified harvest window for
  guava was in the sources used, so none is invented.
- The quiz covers only the facts in this guide; it is not a general
  knowledge test.

## Status

Complete. Built and tested 2026-12-10. Ready to publish.

## Sources

- BBS Yearbook 2025 — guava area 18,211 ha, production 266,405 t in
  2024–25 (up from 257,985 t).
- Department of Agricultural Extension (DAE) — production estimate
  about 6.64 lakh tonnes; Nesarabad (Pirojpur) 7,656 t on 835 ha;
  Jhalokati + Pirojpur + Barishal about one-sixth of national output
  (~44,000 t), via the Daily Star, August 2023.
- USDA FoodData Central, FDC 173044 (guavas, raw, common) — per 100 g:
  68 kcal, protein 2.55 g, fat 0.95 g, carbohydrate 14.32 g, fibre
  5.4 g, sugars 8.92 g, vitamin C 228.3 mg, potassium 417 mg, folate
  49 µg, vitamin A 624 IU, sodium 2 mg, calcium 22 mg, iron 0.26 mg,
  water 80.8 g; one fruit without refuse ≈ 55 g ≈ 37 kcal.
- BARC Fertilizer Recommendation Guide 2024 and BAU Digital Herbarium —
  variety facts: Kazi Peyara = BARI Peyara-1 (Thailand, 1980s, oblong,
  ~500 g); BARI Peyara-2 (1996, ~400 g, creamy white flesh, fruits
  twice a year, TSS 10%); BARI Peyara-3 (2003, ~180 g, pink pulp,
  slightly sour, TSS 8%); BAU Peyara-1 Misti (round, sweet, soft-seeded,
  semi-dwarf); BAU Peyara-2 Ranga (red flesh, 300–600 g, 2006);
  BAU Peyara-4 Apple (high yielding, fruit-fly prone); BAU Peyara-6
  Jelly (red flesh, high pectin, 2008); Swarupkathi (Barishal local,
  oval-round, white sweet soft flesh, few seeds); Thai Golden-8
  (commercial, year-round); Deshi Peyara (homestead seedling, small,
  aromatic, seedy).
- BAMIS — planting time May–September; best growth at 23–28 °C.
- Daily Star (2016) — Bhimruli floating guava market (Jhalokati Sadar,
  Kirtipasha canal): about 200 years old, season Asharh–Bhadra
  (mid-June–mid-September), peak July–August, ~10,000 maunds sold a day
  in season, trading ~9 am–noon, ~7,000 orchards in 30 villages.
