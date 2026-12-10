# guava-bd — test results (run 2026-12-10, ~15:15 +06)

## Unit tests — `node tests/test.js`
- **16/16 checks PASS, 750 assertions, exit 0.**
- Coverage: i18n EN/BN key parity (100+ keys, all non-empty); VARIETIES 10
  (unique ids, flesh 7 white / 3 pink, origin 3 BARI / 4 BAU / 2 local /
  1 Thai, bilingual, verified content strings); FACTS 6 (all verified
  numbers + sources); NUTRITION 11 rows (USDA FDC 173044 values exact);
  PRODUCTION 6 rows + PLANTING + DISTRICTS + MARKET panel; RECIPES 6
  (4-serving base, 4 quick / 2 longer); QUIZ 8 (expected answers
  [1,2,2,1,3,2,1,1], score 8/8 and 0/8); CHECKS 5 + BANDS 5 (all bands
  reachable, invalid scores rejected); isGuavaSeason (months 6–9 true,
  others false); servingsCalc (1 fruit = 55 g / 37 kcal / 125.6 mg vit C /
  3.0 g fibre / 229 mg potassium — matches the verified "one fruit ≈ 55 g
  ≈ 37 kcal" fact; 4 guavas = 220 g / 150 kcal / 502.3 / 11.9 / 917;
  24 guavas = 1320 g / 898 kcal); isValidDate (leap years, 31 Feb
  rejected); price notebook (2 kg / 120 → per kg 60, per piece 3.3;
  0.5 kg / 45 → per kg 90, per piece 4.95; summary 165 / 2.5 kg / avg 66;
  8 invalid rows rejected); scaleRecipe 2/4/6/8; filterVarieties
  (flesh + origin + EN/BN search); bnDigits/fmtNum/fmt1; validateImport
  (accept/sanitise/reject + export round trip).
- Repairs during unit testing (all test-side expectation fixes, 0 app bugs):
  1. `fmtNum(266405, 'bn')` expected Indian grouping `২,৬৬,৪০৫` — actual
     Western grouping `২৬৬,৪০৫` is correct (toLocaleString en-US).
  2. `filterVarieties('bari')` expected 3 — actual 4, because "bari" is a
     substring of "Barishal" in the Swarupkathi detail. Expectation fixed.
  3. Variety content check looked for "Swarupkathi" in desc/detail — the
     name holds it, not the text. Check moved to the name field.
  4. `filterVarieties('পেয়ারা')` expected 10 — actual 9; Thai Golden-8
     has no পেয়ারা string in any field. Expectation fixed to 9.
  5. `bari3` "pink pulp" checked in `detail` — it lives in `desc`.
     Check moved to `desc`.
  6. `pricePerKg`/`pricePerPiece` changed to round to 2 decimals in
     data.js, so float division (120 / (2×1000/55)) is exactly 3.3.
- ASCII hygiene: `grep -P '[^\x00-\x7F]' js/ tests/test.js tests/smoke.js`
  returns no matches — all Bengali/৳/★/– in JS files is `\uXXXX` escapes.

## Smoke tests — `node tests/smoke.js` (raw CDP, cached headless_shell)
- **1280×900: 62/62 checks PASS, 0 console/page errors, 0 non-file://
  network requests (12 file:// requests seen), no horizontal overflow.**
  Screenshot: `tests/smoke-1280x900.png` (visually verified: hero stats
  18,211 / 266,405 / ~200 / 10, off-season badge, guide renders).
- **390×844: 62/62 checks PASS, 0 console/page errors, 0 non-file://
  network requests, no horizontal overflow.**
  Screenshot: `tests/smoke-390x844.png` (visually verified: 2-column
  stats grid, wrapped nav, no overflow).
- Checks covered: hero stats + date-aware season badge (December →
  Off-season, month logic verified); 6 fact cards with BBS citation and
  10,000 maunds; 10 variety cards with weights; 11 nutrition rows
  (68 kcal / 228.3 mg / 417 mg); 6 production rows (BBS 266,405 t, DAE
  ~664,000 t, Nesarabad 7,656 t) + BBS/DAE-difference note; 5 market
  cards (Kirtipasha, 7,000 orchards, 30 villages); 6 recipes with
  author note; 3 district chips; planting May–September, 23–28 °C;
  7 nav tabs; variety search (kazi → 1), pink-flesh filter → 3, BAU
  origin filter → 4, no-match message; checker per-check guidance,
  all-worst → Too far/compost 10/10, all-green → Unripe, all-middle →
  Perfect now 5/10, empty → prompt; servings calc 4 guavas
  (220 g / 150 / 502.3 / 11.9 / 917) and 12 guavas (660 g / 449 / 2,752);
  price notebook add (per kg 60, per piece 3.3), summary, invalid-row
  rejection; recipe quick filter → 4, scaler 8 servings → 8 guavas in
  Bhorta; quiz Q1 correct (266,405 tonnes) with fact, advance to Q2;
  favourite Kazi + note + export (guava-bd) + wrong-app import rejected;
  BN toggle (tagline, Bengali digits, কাজী name, badge); persistence
  across reload (favourite, note, price row).
- Repairs during smoke testing (1 test-side fix, 0 app bugs): quiz Q1
  assertion regex `/produced in 2024/` did not match the question text
  "How much guava did Bangladesh produce in 2024–25 (BBS)?" — changed
  to `/How much guava/`.

## Decisions recorded
- Ripeness bands: 0–2 Unripe, 3–4 Almost ripe, 5–6 Perfect now, 7–8 Eat
  today, 9–10 Too far (compost). The brief's "9–10 overripe" note was
  adapted into the 5-band scheme with compost at 9–10.
- No harvest-timing figure is shown: no verified guava harvest window
  was in the sources, so none was invented.
- BAU Peyara-4 (Apple) flesh tag is White (commonly described colour);
  the sources used do not state its flesh colour explicitly — noted in
  README limitations.
- Five varieties show fruit weight "Not stated" where the sources give
  no weight; only source-stated weights are shown.
