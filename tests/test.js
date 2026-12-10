// guava-bd - node unit tests. Run: node tests/test.js
const D = require('../js/data.js');
const I18N = require('../js/i18n.js');
const assert = require('assert');
let n = 0, asserts = 0;
function check(name, fn) { n++; try { fn(); console.log('ok - ' + name); } catch (e) { console.log('FAIL - ' + name + ': ' + e.message); process.exitCode = 1; } }
const eq = (a, b, m) => { asserts++; assert.strictEqual(a, b, m); };
const ok = (v, m) => { asserts++; assert.ok(v, m); };

// 1. i18n parity: en/bn identical keys, all non-empty
check('i18n en/bn identical keys, all non-empty', () => {
  const ek = Object.keys(I18N.en).sort(), bk = Object.keys(I18N.bn).sort();
  assert.deepStrictEqual(ek, bk, 'key sets differ');
  ok(ek.length >= 100, 'expected >=100 i18n keys, got ' + ek.length);
  for (const k of ek) {
    for (const side of ['en', 'bn']) {
      const v = I18N[side][k];
      ok(String(v).trim().length > 0, side + ' empty: ' + k);
    }
  }
});

// 2. VARIETIES 10: unique ids, flesh/origin counts, bilingual, verified content
check('VARIETIES 10, unique ids, flesh/origin, bilingual', () => {
  eq(D.VARIETIES.length, 10);
  eq(new Set(D.VARIETIES.map(v => v.id)).size, 10);
  eq(D.VARIETIES.filter(v => v.flesh === 'white').length, 7);
  eq(D.VARIETIES.filter(v => v.flesh === 'pink').length, 3);
  eq(D.VARIETIES.filter(v => v.origin === 'bari').length, 3);
  eq(D.VARIETIES.filter(v => v.origin === 'bau').length, 4);
  eq(D.VARIETIES.filter(v => v.origin === 'local').length, 2);
  eq(D.VARIETIES.filter(v => v.origin === 'thai').length, 1);
  for (const v of D.VARIETIES) {
    ok(v.name.en && v.name.bn && v.desc.en && v.desc.bn && v.detail.en && v.detail.bn, 'bilingual ' + v.id);
    ok(/[\u0980-\u09FF]/.test(v.name.bn), 'bn name ' + v.id);
    ok(v.weight.en && v.weight.bn, 'weight ' + v.id);
    ok(['white', 'pink'].includes(v.flesh), 'flesh ' + v.id);
    ok(['bari', 'bau', 'local', 'thai'].includes(v.origin), 'origin ' + v.id);
  }
  const joined = D.VARIETIES.map(v => v.desc.en + ' ' + v.detail.en).join(' ');
  for (const s of ['Thailand', '1980s', '500 g', '1996', '400 g', 'TSS 10%', '2003',
    '180 g', 'TSS 8%', '2006', '300\u2013600 g', '2008', 'pectin',
    'semi-dwarf', 'fruit-fly', 'twice a year']) {
    ok(joined.includes(s), 'variety detail missing: ' + s);
  }
  // Kazi = BARI Peyara-1; BARI-3 is the pink, slightly sour one
  ok(D.VARIETIES.find(v => v.id === 'swarupkathi').name.en.includes('Swarupkathi'));
  ok(D.VARIETIES.find(v => v.id === 'thai8').name.en.includes('Golden-8'));
  ok(D.VARIETIES.find(v => v.id === 'deshi').name.en.includes('Deshi'));
  ok(D.VARIETIES.find(v => v.id === 'kazi').name.en.includes('BARI Peyara-1'));
  ok(D.VARIETIES.find(v => v.id === 'bari3').desc.en.includes('pink pulp'));
  ok(D.VARIETIES.find(v => v.id === 'bau6').detail.en.includes('jelly and jam'));
});

// 3. FACTS 6: verified numbers only, sources present
check('FACTS 6, verified numbers, sources', () => {
  eq(D.FACTS.length, 6);
  const joined = D.FACTS.map(f => f.en).join(' ');
  for (const s of ['18,211', '266,405', '257,985', '6.64 lakh', '200 years old',
    'Asharh', 'Bhadra', '10,000 maunds', '9 am', '44,000', 'one-sixth',
    '55 g', '37 kcal', '228.3 mg']) {
    ok(joined.includes(s), 'fact missing: ' + s);
  }
  for (const f of D.FACTS) {
    ok(f.en && f.bn && f.source, 'fact fields ' + f.id);
    ok(/[\u0980-\u09FF]/.test(f.bn), 'bn fact ' + f.id);
  }
  eq(new Set(D.FACTS.map(f => f.id)).size, 6);
  ok(D.FACTS.find(f => f.id === 'dae').en.includes('figures differ by source'));
});

// 4. NUTRITION 11 rows, USDA FDC 173044 values exact
check('NUTRITION 11 rows, USDA values exact', () => {
  eq(D.NUTRITION.length, 11);
  const byName = {};
  D.NUTRITION.forEach(r => byName[r.name.en] = r);
  eq(byName['Energy'].value, '68'); eq(byName['Energy'].unit, 'kcal');
  eq(byName['Protein'].value, '2.55');
  eq(byName['Fat'].value, '0.95');
  eq(byName['Carbohydrate'].value, '14.32');
  eq(byName['Fibre'].value, '5.4');
  eq(byName['Sugars'].value, '8.92');
  eq(byName['Vitamin C'].value, '228.3'); eq(byName['Vitamin C'].unit, 'mg');
  eq(byName['Potassium'].value, '417');
  eq(byName['Folate'].value, '49'); eq(byName['Folate'].unit, '\u00b5g');
  eq(byName['Vitamin A'].value, '624'); eq(byName['Vitamin A'].unit, 'IU');
  eq(byName['Water'].value, '80.8');
  for (const r of D.NUTRITION) ok(r.name.en && r.name.bn, 'bilingual nutrition ' + r.name.en);
});

// 5. PRODUCTION 6 rows, PLANTING, DISTRICTS, MARKET panel
check('PRODUCTION 6 rows, planting, districts, market panel', () => {
  eq(D.PRODUCTION.length, 6);
  const joined = D.PRODUCTION.map(r => r.label.en + ' ' + r.value).join(' ');
  for (const s of ['18,211 ha', '266,405 t', '257,985 t', '~664,000 t', '7,656 t', '835 ha', '~44,000 t']) {
    ok(joined.includes(s), 'production missing: ' + s);
  }
  ok(D.PRODUCTION.find(r => r.value === '7,656 t').source.includes('Aug 2023'));
  eq(D.PLANTING.length, 2);
  ok(D.PLANTING[0].window.en.includes('May') && D.PLANTING[0].window.en.includes('September'));
  ok(D.PLANTING[1].window.en.includes('23') && D.PLANTING[1].window.en.includes('28'));
  eq(D.DISTRICTS.length, 3);
  ok(D.DISTRICTS.map(d => d.en).includes('Jhalokati'));
  ok(D.DISTRICTS.map(d => d.en).includes('Pirojpur'));
  ok(D.DISTRICTS.map(d => d.en).includes('Barishal'));
  eq(D.MARKET.length, 5);
  const mjoined = D.MARKET.map(m => m.text.en).join(' ');
  for (const s of ['Kirtipasha', '200 years', 'Asharh', '10,000 maunds', '9 am', '7,000', '30 villages']) {
    ok(mjoined.includes(s), 'market panel missing: ' + s);
  }
  ok(D.WHAT.length === 2 && D.WHAT[0].en.includes('Psidium guajava') && D.WHAT[1].en.includes('228 mg'));
});

// 6. RECIPES 6: 4-serving base, times, bilingual, author note is in i18n
check('RECIPES 6, 4-serving base, times, bilingual', () => {
  eq(D.RECIPES.length, 6);
  eq(new Set(D.RECIPES.map(r => r.id)).size, 6);
  eq(D.RECIPES.filter(r => r.timeCat === 'quick').length, 4);
  eq(D.RECIPES.filter(r => r.timeCat === 'longer').length, 2);
  for (const r of D.RECIPES) {
    ok(r.name.en && r.name.bn, 'bilingual recipe ' + r.id);
    ok(r.minutes >= 10 && r.minutes <= 60, 'minutes ' + r.id);
    ok(r.ingredients.length >= 4, 'ingredients ' + r.id);
    ok(r.steps.length >= 3, 'steps ' + r.id);
    for (const ing of r.ingredients) ok(ing.qty > 0 && ing.unit.en && ing.item.en && ing.item.bn, 'ingredient ' + r.id);
    for (const s of r.steps) ok(s.en && s.bn, 'step ' + r.id);
  }
  const names = D.RECIPES.map(r => r.name.en).join(' ');
  for (const w of ['Bhorta', 'Chutney', 'Jelly', 'Sorbot', 'Salad', 'Achar']) ok(names.includes(w), 'recipe missing: ' + w);
  ok(I18N.en.recAuthorNote.includes("Author's own"));
});

// 7. QUIZ 8: answers verified against facts, 4 options each
check('QUIZ 8, answers verified, 4 options each', () => {
  eq(D.QUIZ.length, 8);
  const expected = [1, 2, 2, 1, 3, 2, 1, 1];
  assert.deepStrictEqual(D.quizExpected(), expected);
  D.QUIZ.forEach((q, i) => {
    eq(q.opts.length, 4, 'Q' + (i + 1));
    eq(q.answer, expected[i], 'Q' + (i + 1) + ' answer');
    ok(q.q.en && q.q.bn && q.fact.en && q.fact.bn);
    for (const o of q.opts) ok(o.en && o.bn);
  });
  eq(D.quizScore([1, 2, 2, 1, 3, 2, 1, 1]), 8);
  eq(D.quizScore([0, 0, 0, 0, 0, 0, 0, 0]), 0);
  eq(D.quizScore([]), 0);
  // every quiz answer is backed by a fact in FACTS / VARIETIES / PLANTING
  const facts = D.FACTS.map(f => f.en).join(' ');
  ok(facts.includes('266,405') && facts.includes('228.3') && facts.includes('200 years'));
  ok(D.PLANTING[0].window.en.includes('May'));
});

// 8. CHECKS 5 + BANDS 5: all bands reachable, hints present
check('CHECKS 5 + BANDS 5, all bands reachable', () => {
  eq(D.CHECKS.length, 5);
  eq(D.BANDS.length, 5);
  for (const c of D.CHECKS) { eq(c.options.length, 3, c.id); ok(c.label.en && c.label.bn && c.hint.en && c.hint.bn, 'check fields ' + c.id); }
  eq(D.bandFor(0), 'unripe'); eq(D.bandFor(2), 'unripe');
  eq(D.bandFor(3), 'almost'); eq(D.bandFor(4), 'almost');
  eq(D.bandFor(5), 'perfect'); eq(D.bandFor(6), 'perfect');
  eq(D.bandFor(7), 'eattoday'); eq(D.bandFor(8), 'eattoday');
  eq(D.bandFor(9), 'toofar'); eq(D.bandFor(10), 'toofar');
  eq(D.ripenessScore([0, 0, 0, 0, 0]).band, 'unripe');
  eq(D.ripenessScore([1, 1, 0, 1, 0]).band, 'almost');
  eq(D.ripenessScore([1, 1, 1, 1, 1]).band, 'perfect');
  eq(D.ripenessScore([2, 2, 2, 1, 0]).band, 'eattoday');
  eq(D.ripenessScore([2, 2, 2, 2, 2]).band, 'toofar');
  eq(D.ripenessScore([2, 2, 2, 2, 2]).total, 10);
  eq(D.ripenessScore([0, 0, 0, 0]), null);
  eq(D.ripenessScore([0, 0, 0, 0, 3]), null);
  eq(D.ripenessScore([0, 0, 0, 0, -1]), null);
});

// 9. isGuavaSeason: June-September peak
check('isGuavaSeason June-September peak', () => {
  for (const m of [6, 7, 8, 9]) eq(D.isGuavaSeason(m), true, 'month ' + m);
  for (const m of [1, 2, 3, 4, 5, 10, 11, 12]) eq(D.isGuavaSeason(m), false, 'month ' + m);
  eq(D.isGuavaSeason(0), false); eq(D.isGuavaSeason(13), false);
  eq(D.isGuavaSeason('7'), false);
});

// 10. servingsCalc: 1 / 4 / 24 guavas, validation; 1 fruit = 37 kcal cross-check
check('servingsCalc math at 1/4/24 guavas', () => {
  const one = D.servingsCalc(1);
  eq(one.weightG, 55); eq(one.kcal, 37); eq(one.vitCmg, 125.6); eq(one.fibreG, 3); eq(one.potassiumMg, 229);
  const four = D.servingsCalc(4);
  eq(four.weightG, 220); eq(four.kcal, 150); eq(four.vitCmg, 502.3); eq(four.fibreG, 11.9); eq(four.potassiumMg, 917);
  const all = D.servingsCalc(24);
  eq(all.weightG, 1320); eq(all.kcal, 898); eq(all.vitCmg, 3013.6); eq(all.fibreG, 71.3); eq(all.potassiumMg, 5504);
  eq(D.servingsCalc(0), null); eq(D.servingsCalc(25), null);
  eq(D.servingsCalc(2.5), null); eq(D.servingsCalc('4'), null); eq(D.servingsCalc(NaN), null);
});

// 11. isValidDate: leap years, 31 Feb rejected
check('isValidDate leap years and invalid dates', () => {
  eq(D.isValidDate('2028-02-29'), true);   // leap year
  eq(D.isValidDate('2024-02-29'), true);   // leap year
  eq(D.isValidDate('2026-02-29'), false);  // not a leap year
  eq(D.isValidDate('2026-02-31'), false);  // 31 Feb does not exist
  eq(D.isValidDate('2026-04-31'), false);  // April has 30 days
  eq(D.isValidDate('2026-04-30'), true);
  eq(D.isValidDate('2026-12-31'), true);
  eq(D.isValidDate('2026-13-01'), false);
  eq(D.isValidDate('2026-00-10'), false);
  eq(D.isValidDate('2026-1-5'), false);    // must be zero-padded
  eq(D.isValidDate('2026/01/05'), false);
  eq(D.isValidDate(''), false);
  eq(D.isValidDate(null), false);
  eq(D.isLeapYear(2000), true); eq(D.isLeapYear(1900), false); eq(D.isLeapYear(2028), true);
  eq(D.daysInMonth(2028, 2), 29); eq(D.daysInMonth(2026, 2), 28);
});

// 12. Price notebook math (per-kg / per-piece at 55 g per fruit / summary)
check('price notebook math (per-kg / per-piece / summary)', () => {
  const row = { date: '2026-12-01', market: 'Kawran Bazar', kg: 2, total: 120 };
  eq(D.validatePriceRow(row), true);
  eq(D.pricePerKg(row), 60);
  eq(D.pricePerPiece(row), 3.3); // 120 / (2*1000/55) = 3.3
  const row2 = { date: '2026-12-03', market: 'Badda', kg: 0.5, total: 45 };
  eq(D.pricePerKg(row2), 90);
  eq(D.pricePerPiece(row2), 4.95); // 45 / (0.5*1000/55) = 4.95
  const s = D.priceSummary([row, row2]);
  eq(s.count, 2); eq(s.totalSpent, 165); eq(s.totalKg, 2.5); eq(s.avgPerKg, 66);
  eq(D.priceSummary([]).avgPerKg, 0);
  eq(D.validatePriceRow({ date: '2026-02-31', market: 'X', kg: 1, total: 50 }), false);
  eq(D.validatePriceRow({ date: '2026-12-01', market: '', kg: 1, total: 50 }), false);
  eq(D.validatePriceRow({ date: '2026-12-01', market: 'X', kg: 0, total: 50 }), false);
  eq(D.validatePriceRow({ date: '2026-12-01', market: 'X', kg: 0.05, total: 50 }), false);
  eq(D.validatePriceRow({ date: '2026-12-01', market: 'X', kg: 501, total: 50 }), false);
  eq(D.validatePriceRow({ date: '2026-12-01', market: 'X', kg: 1, total: 0 }), false);
  eq(D.validatePriceRow({ date: '2026-12-01', market: 'X', kg: 1, total: 100001 }), false);
  eq(D.validatePriceRow(null), false);
});

// 13. Recipe scaler 2/4/6/8
check('scaleRecipe 2/4/6/8 servings', () => {
  const r = D.RECIPES.find(x => x.id === 'bhorta');
  const s2 = D.scaleRecipe(r, 2);
  eq(s2[0].qty, 2);            // 4 guavas -> 2
  eq(s2[4].qty, 0.25);         // 0.5 tsp salt -> 0.25
  const s4 = D.scaleRecipe(r, 4);
  eq(s4[0].qty, 4); eq(s4[3].qty, 1);
  const s6 = D.scaleRecipe(r, 6);
  eq(s6[0].qty, 6); eq(s6[4].qty, 0.75);
  const s8 = D.scaleRecipe(r, 8);
  eq(s8[0].qty, 8); eq(s8[3].qty, 2);
  const jelly = D.RECIPES.find(x => x.id === 'jelly');
  eq(D.scaleRecipe(jelly, 2)[3].qty, 0.25); // 0.5 tsp lemon juice -> 0.25
  eq(D.scaleRecipe(r, 3), null); eq(D.scaleRecipe(r, 5), null); eq(D.scaleRecipe(null, 4), null);
});

// 14. filterVarieties + filterRecipes
check('filterVarieties search + flesh + origin, filterRecipes time', () => {
  eq(D.filterVarieties('', 'all', 'all').length, 10);
  eq(D.filterVarieties('', 'white', 'all').length, 7);
  eq(D.filterVarieties('', 'pink', 'all').length, 3);
  eq(D.filterVarieties('', 'all', 'bari').length, 3);
  eq(D.filterVarieties('', 'all', 'bau').length, 4);
  eq(D.filterVarieties('', 'all', 'local').length, 2);
  eq(D.filterVarieties('', 'all', 'thai').length, 1);
  eq(D.filterVarieties('', 'pink', 'bau').length, 2); // Ranga + Jelly
  eq(D.filterVarieties('kazi', 'all', 'all').length, 1);
  eq(D.filterVarieties('ranga', 'all', 'all').length, 1);
  eq(D.filterVarieties('red', 'all', 'all').length, 2); // Ranga + Jelly
  eq(D.filterVarieties('bari', 'all', 'all').length, 4); // 3 BARI + Swarupkathi (Barishal)
  eq(D.filterVarieties('\u09aa\u09c7\u09af\u09bc\u09be\u09b0\u09be', 'all', 'all').length, 9); // peyara in 9 of 10 (Thai Golden-8 has none)
  eq(D.filterVarieties('zzz', 'all', 'all').length, 0);
  eq(D.filterRecipes('all').length, 6);
  eq(D.filterRecipes('quick').length, 4);
  eq(D.filterRecipes('longer').length, 2);
});

// 15. bnDigits / fmtNum / fmt1
check('bnDigits, fmtNum, fmt1', () => {
  eq(D.bnDigits('0'), '\u09E6');
  eq(D.bnDigits('18211'), '\u09e7\u09ee\u09e8\u09e7\u09e7');
  eq(D.bnDigits('~200'), '~\u09e8\u09e6\u09e6');
  eq(D.fmtNum(266405, 'bn'), '\u09e8\u09ec\u09ec,\u09ea\u09e6\u09eb');
  eq(D.fmtNum(266405, 'en'), '266,405');
  eq(D.fmt1(2.7), '2.7'); eq(D.fmt1(2.0), '2'); eq(D.fmt1(0.25), '0.3');
});

// 16. validateImport accept/reject/sanitise + export round trip
check('validateImport accept/reject/sanitise', () => {
  const good = D.validateImport({ app: 'guava-bd', state: {
    lang: 'bn', favVarieties: ['kazi', 'nope'], favRecipes: ['jelly'],
    notes: [{ id: 'n1', text: 'hello', date: '2026-12-01' }, { id: 'n2', text: '', date: '2026-12-01' },
            { id: 'n3', text: 'bad date', date: '2026-02-31' }],
    prices: [{ date: '2026-12-01', market: 'X', kg: 2, total: 120 },
             { date: '2026-02-31', market: 'X', kg: 1, total: 50 }],
    quizBest: 7 } });
  eq(good.lang, 'bn');
  assert.deepStrictEqual(good.favVarieties, ['kazi']);
  assert.deepStrictEqual(good.favRecipes, ['jelly']);
  eq(good.notes.length, 1); eq(good.notes[0].id, 'n1');
  eq(good.prices.length, 1); eq(good.prices[0].total, 120);
  eq(good.quizBest, 7);
  eq(D.validateImport({ app: 'banana-bd', state: {} }), null);
  eq(D.validateImport({ state: {} }), null);
  eq(D.validateImport(null), null);
  const def = D.validateImport({ app: 'guava-bd', state: {} });
  eq(def.lang, 'en');
  assert.deepStrictEqual(def.favVarieties, []);
  assert.deepStrictEqual(def.notes, []);
  assert.deepStrictEqual(def.prices, []);
  eq(def.quizBest, 0);
  eq(D.validateImport({ app: 'guava-bd', state: { quizBest: 99 } }).quizBest, 8);
  // export round trip: validateImport accepts its own export shape
  const exported = { app: 'guava-bd', state: good };
  const back = D.validateImport(JSON.parse(JSON.stringify(exported)));
  eq(back.quizBest, 7); eq(back.prices.length, 1);
});

console.log('\n' + n + ' unit checks run, ' + asserts + ' assertions, exit ' + (process.exitCode ? 'FAIL' : 'PASS'));
