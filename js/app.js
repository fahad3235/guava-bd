// guava-bd - app logic (browser only). Pure ASCII.
// All user-visible strings come from I18N / GUAVA_DATA (data.js, i18n.js).
(function () {
  'use strict';
  var KEY = 'guava-bd';
  var DEFAULTS = { lang: 'en', favVarieties: [], favRecipes: [],
    notes: [], prices: [], quizBest: 0 };

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULTS));
      var v = validateImport(JSON.parse(raw));
      if (!v) return JSON.parse(JSON.stringify(DEFAULTS));
      return v;
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULTS)); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ app: KEY, state: state })); } catch (e) {}
  }
  var state = load();
  function t(k) { return I18N[state.lang][k]; }
  function L(obj) { return obj[state.lang]; }
  function el(id) { return document.getElementById(id); }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fmtDate(iso) {
    if (state.lang === 'bn') return bnDigits(iso.split('-').reverse().join('/'));
    var p = iso.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function shuffle(a) {
    var arr = a.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  // ---------- static chrome ----------
  var NAV = [['guide', 'navGuide'], ['varieties', 'navVarieties'], ['checker', 'navChecker'],
    ['kitchen', 'navKitchen'], ['recipes', 'navRecipes'], ['quiz', 'navQuiz'], ['mypeyara', 'navMyPeyara']];
  function renderNav() {
    el('main-nav').innerHTML = NAV.map(function (n) {
      return '<a href="#' + n[0] + '">' + t(n[1]) + '</a>';
    }).join('');
  }
  function renderChrome() {
    el('app-title').textContent = t('appTitle');
    document.title = t('appTitle') + ' - Peyara Guide';
    el('tagline').textContent = t('tagline');
    el('lang-label').textContent = t('langLabel');
    el('lang-en').classList.toggle('on', state.lang === 'en');
    el('lang-bn').classList.toggle('on', state.lang === 'bn');
    renderNav();
    var inSeason = isGuavaSeason(new Date().getMonth() + 1);
    el('hero-badge').textContent = inSeason ? t('heroBadgeIn') : t('heroBadgeOff');
    var stats = [
      { n: 18211, label: 'stat1' }, { n: 266405, label: 'stat2' },
      { s: '~200', label: 'stat3' }, { n: 10, label: 'stat4' }
    ];
    el('stats').innerHTML = stats.map(function (s) {
      var num = s.s !== undefined ? (state.lang === 'bn' ? bnDigits(s.s) : s.s) : fmtNum(s.n, state.lang);
      return '<div class="stat"><strong>' + num + '</strong><span>' + t(s.label) + '</span></div>';
    }).join('');
    el('stats-note').textContent = t('statsNote');
    el('footer-note').textContent = t('footerNote');
  }

  // ---------- Guide ----------
  function renderGuide() {
    el('guide-title').textContent = t('guideTitle');
    el('guide-sub').textContent = t('guideSub');
    el('what-title').textContent = t('whatTitle');
    el('guide-what').innerHTML = WHAT.map(function (p) { return '<p>' + L(p) + '</p>'; }).join('');
    el('facts-title').textContent = t('factsTitle');
    el('facts-sub').textContent = t('factsSub');
    el('fact-grid').innerHTML = FACTS.map(function (f) {
      return '<div class="fact"><p>' + L(f) + '</p><p class="src">' + t('sourceLabel') + ': ' + f.source + '</p></div>';
    }).join('');
    el('regions-title').textContent = t('regionsTitle');
    el('regions').innerHTML = DISTRICTS.map(function (d) { return '<span class="chip">' + L(d) + '</span>'; }).join('');
    el('regions-note').textContent = t('regionsNote');
    el('planting-title').textContent = t('plantingTitle');
    el('planting').innerHTML = PLANTING.map(function (p) {
      return '<div class="mini-card"><h4>' + L(p.window) + '</h4><p>' + L(p.note) + '</p></div>';
    }).join('');
    el('production-title').textContent = t('productionTitle');
    el('production-sub').textContent = t('productionSub');
    el('th-figure').textContent = t('figureCol');
    el('th-value').textContent = t('valueCol');
    el('th-source').textContent = t('sourceCol');
    el('production-body').innerHTML = PRODUCTION.map(function (r) {
      return '<tr><td>' + L(r.label) + '</td><td>' + (state.lang === 'bn' ? bnDigits(r.value) : r.value) + '</td><td>' + r.source + '</td></tr>';
    }).join('');
    el('production-note').textContent = t('productionNote');
    el('nutrition-title').textContent = t('nutritionTitle');
    el('nutrition-note').textContent = t('nutritionNote');
    el('th-nutrient').textContent = t('nutrientCol');
    el('th-per100').textContent = t('per100Col');
    el('nutrition-body').innerHTML = NUTRITION.map(function (n) {
      return '<tr><td>' + L(n.name) + '</td><td>' + (state.lang === 'bn' ? bnDigits(n.value) : n.value) + ' ' + n.unit + '</td></tr>';
    }).join('');
    el('market-title').textContent = t('marketTitle');
    el('market-sub').textContent = t('marketSub');
    el('market-panel').innerHTML = MARKET.map(function (m) {
      return '<div class="mini-card"><h4>' + L(m.label) + '</h4><p>' + L(m.text) + '</p></div>';
    }).join('');
  }

  // ---------- Varieties ----------
  var varFlesh = 'all';
  var varOrigin = 'all';
  function fleshLabel(f) {
    return f === 'pink' ? t('fleshPink') : t('fleshWhite');
  }
  function originLabel(o) {
    if (o === 'bari') return t('originBari');
    if (o === 'bau') return t('originBau');
    if (o === 'local') return t('originLocal');
    return t('originThai');
  }
  function renderVarieties() {
    el('var-title').textContent = t('varTitle');
    el('var-sub').textContent = t('varSub');
    el('var-search').placeholder = t('varSearchPh');
    el('var-flesh-filters').innerHTML = ['all', 'white', 'pink'].map(function (f) {
      var label = f === 'all' ? t('varFilterAll') : f === 'white' ? t('varFilterWhite') : t('varFilterPink');
      return '<button type="button" class="filter-btn' + (varFlesh === f ? ' on' : '') + '" data-flesh="' + f + '">' + label + '</button>';
    }).join('');
    el('var-origin-filters').innerHTML = ['all', 'bari', 'bau', 'local', 'thai'].map(function (o) {
      var label = o === 'all' ? t('varFilterAll') : o === 'bari' ? t('varFilterBari') : o === 'bau' ? t('varFilterBau') : o === 'local' ? t('varFilterLocal') : t('varFilterThai');
      return '<button type="button" class="filter-btn' + (varOrigin === o ? ' on' : '') + '" data-origin="' + o + '">' + label + '</button>';
    }).join('');
    Array.prototype.forEach.call(el('var-flesh-filters').querySelectorAll('.filter-btn'), function (b) {
      b.addEventListener('click', function () { varFlesh = b.getAttribute('data-flesh'); renderVarieties(); });
    });
    Array.prototype.forEach.call(el('var-origin-filters').querySelectorAll('.filter-btn'), function (b) {
      b.addEventListener('click', function () { varOrigin = b.getAttribute('data-origin'); renderVarieties(); });
    });
    var q = el('var-search').value || '';
    var list = filterVarieties(q, varFlesh, varOrigin);
    el('variety-grid').innerHTML = list.map(function (v) {
      var fav = state.favVarieties.indexOf(v.id) !== -1;
      return '<div class="variety"><div class="variety-head"><div><span class="tag-pill' + (v.flesh === 'pink' ? ' pink' : '') + '">' + fleshLabel(v.flesh) + '</span><h4>' + L(v.name) + '</h4></div>' +
        '<button type="button" class="star' + (fav ? ' on' : '') + '" data-var="' + v.id + '" title="' + (fav ? t('favRemove') : t('favAdd')) + '" aria-label="' + (fav ? t('favRemove') : t('favAdd')) + '">' + (fav ? '\u2605' : '\u2606') + '</button></div>' +
        '<p>' + L(v.desc) + '</p><p><strong>' + t('originLabel') + ':</strong> ' + originLabel(v.origin) + '</p>' +
        '<p><strong>' + t('weightLabel') + ':</strong> ' + L(v.weight) + '</p>' +
        '<p>' + L(v.detail) + '</p></div>';
    }).join('');
    el('var-nomatch').hidden = list.length > 0;
    el('var-nomatch').textContent = t('varNoMatch');
    el('var-note').textContent = t('varNote');
    Array.prototype.forEach.call(el('variety-grid').querySelectorAll('.star'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-var');
        var i = state.favVarieties.indexOf(id);
        if (i === -1) state.favVarieties.push(id); else state.favVarieties.splice(i, 1);
        save(); renderVarieties(); renderMyPeyara();
      });
    });
  }

  // ---------- Ripeness checker ----------
  var checkSel = [null, null, null, null, null];
  function renderChecker() {
    el('check-title').textContent = t('checkTitle');
    el('check-sub').textContent = t('checkSub');
    el('check-btn').textContent = t('checkBtn');
    el('check-reset').textContent = t('checkReset');
    el('checker-checks').innerHTML = CHECKS.map(function (c, ci) {
      var opts = c.options.map(function (o, oi) {
        var on = checkSel[ci] === oi;
        return '<label class="check-opt"><input type="radio" name="check-' + c.id + '" data-ci="' + ci + '" data-oi="' + oi + '"' + (on ? ' checked' : '') + '><span>' + L(o) + '</span></label>';
      }).join('');
      return '<p class="check-label">' + (state.lang === 'bn' ? bnDigits(String(ci + 1)) : ci + 1) + '. ' + L(c.label) + '</p>' +
        '<p class="check-hint">' + L(c.hint) + '</p><div class="check-row">' + opts + '</div>';
    }).join('');
    Array.prototype.forEach.call(el('checker-checks').querySelectorAll('input'), function (inp) {
      inp.addEventListener('change', function () {
        checkSel[parseInt(inp.getAttribute('data-ci'), 10)] = parseInt(inp.getAttribute('data-oi'), 10);
      });
    });
  }
  function doCheck() {
    var box = el('check-result');
    if (checkSel.indexOf(null) !== -1) {
      box.hidden = false; box.className = 'result sweet';
      box.innerHTML = '<p>' + t('checkPick') + '</p>';
      return;
    }
    var r = ripenessScore(checkSel);
    var band = BANDS.filter(function (b) { return b.id === r.band; })[0];
    box.hidden = false; box.className = 'result ' + r.band;
    box.innerHTML = '<h3>' + L(band.title) + '</h3>' +
      '<p>' + t('checkScore') + ': ' + (state.lang === 'bn' ? bnDigits(String(r.total)) : r.total) + ' / ' + (state.lang === 'bn' ? bnDigits('10') : '10') + '</p>' +
      '<p>' + L(band.text) + '</p>' +
      '<p><strong>' + t('checkUse') + ':</strong> ' + L(band.use) + '</p>';
  }
  function resetCheck() {
    checkSel = [null, null, null, null, null];
    renderChecker();
    el('check-result').hidden = true;
  }

  // ---------- Kitchen ----------
  function renderCalc() {
    el('calc-title').textContent = t('calcTitle');
    el('calc-label').textContent = t('calcLabel');
    el('calc-assumption').textContent = t('calcAssumption');
    el('calc-serving-note').textContent = t('calcServingNote');
    var n = parseInt(el('calc-count').value, 10);
    var r = servingsCalc(n);
    if (!r) {
      el('calc-results').innerHTML = '<p class="muted">' + t('calcLabel') + ' 1\u201324</p>';
      return;
    }
    var boxes = [
      { v: fmtNum(r.weightG, state.lang) + ' g', l: t('calcWeight') },
      { v: fmtNum(r.kcal, state.lang), l: t('calcKcal') },
      { v: (state.lang === 'bn' ? bnDigits(fmt1(r.vitCmg)) : fmt1(r.vitCmg)) + ' mg', l: t('calcVitC') },
      { v: (state.lang === 'bn' ? bnDigits(fmt1(r.fibreG)) : fmt1(r.fibreG)) + ' g', l: t('calcFibre') },
      { v: fmtNum(r.potassiumMg, state.lang) + ' mg', l: t('calcPotassium') }
    ];
    el('calc-results').innerHTML = boxes.map(function (b) {
      return '<div class="calc-box"><strong>' + b.v + '</strong><span>' + b.l + '</span></div>';
    }).join('');
  }
  function renderPrices() {
    el('price-title').textContent = t('priceTitle');
    el('price-sub').textContent = t('priceSub');
    el('price-date-label').textContent = t('priceDate');
    el('price-market-label').textContent = t('priceMarket');
    el('price-market').placeholder = t('priceMarketPh');
    el('price-kg-label').textContent = t('priceKg');
    el('price-total-label').textContent = t('priceTotal');
    el('price-add').textContent = t('priceAdd');
    el('th-pdate').textContent = t('priceDate');
    el('th-pmarket').textContent = t('priceMarket');
    el('th-pkg').textContent = t('priceKg');
    el('th-ptotal').textContent = t('priceTotal');
    el('th-pperkg').textContent = t('pricePerKg');
    el('th-pperpiece').textContent = t('pricePerPiece');
    el('price-empty').hidden = state.prices.length > 0;
    el('price-empty').textContent = t('priceEmpty');
    el('price-body').innerHTML = state.prices.map(function (p, i) {
      return '<tr><td>' + fmtDate(p.date) + '</td><td>' + esc(p.market) + '</td>' +
        '<td>' + (state.lang === 'bn' ? bnDigits(fmt1(p.kg)) : fmt1(p.kg)) + '</td>' +
        '<td>' + fmtNum(Math.round(p.total * 100) / 100, state.lang) + '</td>' +
        '<td>' + fmtNum(Math.round(pricePerKg(p) * 100) / 100, state.lang) + '</td>' +
        '<td>' + fmtNum(Math.round(pricePerPiece(p) * 100) / 100, state.lang) + '</td>' +
        '<td><button type="button" class="del-btn" data-price="' + i + '">' + t('priceDelete') + '</button></td></tr>';
    }).join('');
    var s = priceSummary(state.prices);
    if (s.count === 0) { el('price-summary').innerHTML = ''; }
    else {
      el('price-summary').innerHTML =
        '<div class="calc-box"><strong>' + fmtNum(s.totalSpent, state.lang) + '</strong><span>' + t('priceTotalSpent') + ' (\u09F3)</span></div>' +
        '<div class="calc-box"><strong>' + (state.lang === 'bn' ? bnDigits(fmt1(s.totalKg)) : fmt1(s.totalKg)) + '</strong><span>' + t('priceTotalKg') + '</span></div>' +
        '<div class="calc-box"><strong>' + fmtNum(s.avgPerKg, state.lang) + '</strong><span>' + t('priceAvgKg') + ' (\u09F3)</span></div>';
    }
    Array.prototype.forEach.call(el('price-body').querySelectorAll('.del-btn'), function (b) {
      b.addEventListener('click', function () {
        state.prices.splice(parseInt(b.getAttribute('data-price'), 10), 1);
        save(); renderPrices();
      });
    });
  }
  function addPrice() {
    var row = {
      date: el('price-date').value,
      market: el('price-market').value.trim(),
      kg: parseFloat(el('price-kg').value),
      total: parseFloat(el('price-total').value)
    };
    if (!validatePriceRow(row)) {
      el('price-invalid').hidden = false;
      el('price-invalid').textContent = t('priceInvalid');
      return;
    }
    el('price-invalid').hidden = true;
    state.prices.push(row);
    save();
    el('price-market').value = '';
    el('price-kg').value = '';
    el('price-total').value = '';
    renderPrices();
  }
  function renderKitchen() {
    el('kit-title').textContent = t('kitTitle');
    el('kit-sub').textContent = t('kitSub');
    renderCalc();
    renderPrices();
  }

  // ---------- Recipes ----------
  var recFilter = 'all';
  function renderRecipes() {
    el('rec-title').textContent = t('recTitle');
    el('rec-sub').textContent = t('recSub');
    el('rec-filters').innerHTML = ['all', 'quick', 'longer'].map(function (f) {
      var label = f === 'all' ? t('recFilterAll') : f === 'quick' ? t('recFilterQuick') : t('recFilterLonger');
      return '<button type="button" class="filter-btn' + (recFilter === f ? ' on' : '') + '" data-filter="' + f + '">' + label + '</button>';
    }).join('');
    Array.prototype.forEach.call(el('rec-filters').querySelectorAll('.filter-btn'), function (b) {
      b.addEventListener('click', function () { recFilter = b.getAttribute('data-filter'); renderRecipes(); });
    });
    el('rec-servings-label').textContent = t('recServings');
    var servings = parseInt(el('rec-servings').value, 10);
    var list = filterRecipes(recFilter);
    el('recipe-grid').innerHTML = list.map(function (r) {
      var fav = state.favRecipes.indexOf(r.id) !== -1;
      var ings = scaleRecipe(r, servings).map(function (ing) {
        return '<li>' + (state.lang === 'bn' ? bnDigits(fmt1(ing.qty)) : fmt1(ing.qty)) + ' ' + L(ing.unit) + ' ' + L(ing.item) + '</li>';
      }).join('');
      var steps = r.steps.map(function (s, i) {
        return '<li>' + (state.lang === 'bn' ? bnDigits(String(i + 1)) : i + 1) + '. ' + L(s) + '</li>';
      }).join('');
      return '<div class="recipe"><div class="recipe-head"><div><span class="tag-pill">' + t('recTime') + ': ' + (state.lang === 'bn' ? bnDigits(String(r.minutes)) : r.minutes) + ' ' + t('recMinutes') + '</span><h4>' + L(r.name) + '</h4></div>' +
        '<button type="button" class="star' + (fav ? ' on' : '') + '" data-rec="' + r.id + '" title="' + (fav ? t('favRemove') : t('favAdd')) + '" aria-label="' + (fav ? t('favRemove') : t('favAdd')) + '">' + (fav ? '\u2605' : '\u2606') + '</button></div>' +
        '<p class="muted small">' + t('recAuthorNote') + '</p>' +
        '<p><strong>' + t('recIngredients') + ' (' + (state.lang === 'bn' ? bnDigits(String(servings)) : servings) + ' ' + t('recServings') + '):</strong></p><ul>' + ings + '</ul>' +
        '<p><strong>' + t('recSteps') + ':</strong></p><ol>' + steps + '</ol></div>';
    }).join('');
    el('rec-nomatch').hidden = list.length > 0;
    el('rec-nomatch').textContent = t('recNoMatch');
    Array.prototype.forEach.call(el('recipe-grid').querySelectorAll('.star'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-rec');
        var i = state.favRecipes.indexOf(id);
        if (i === -1) state.favRecipes.push(id); else state.favRecipes.splice(i, 1);
        save(); renderRecipes(); renderMyPeyara();
      });
    });
  }

  // ---------- Quiz (shuffled options) ----------
  var quiz = { i: 0, qs: [], started: false };
  function renderQuizHead() {
    el('quiz-title').textContent = t('quizTitle');
    el('quiz-sub').textContent = t('quizSub');
    el('quiz-best-label').textContent = t('quizBest') + ':';
    el('quiz-best').textContent = (state.lang === 'bn' ? bnDigits(String(state.quizBest)) : state.quizBest) + ' / ' + (state.lang === 'bn' ? bnDigits('8') : '8');
    el('quiz-start').textContent = t('quizStart');
    el('quiz-next').textContent = t('quizNext');
    el('quiz-restart').textContent = t('quizRestart');
  }
  function quizShow() {
    var item = quiz.qs[quiz.i];
    var q = item.q;
    el('quiz-q').textContent = t('quizQof') + ' ' + (state.lang === 'bn' ? bnDigits(String(quiz.i + 1)) : quiz.i + 1) + ' ' + t('quizOf') + ' ' + (state.lang === 'bn' ? bnDigits('8') : '8') + ': ' + L(q.q);
    el('quiz-opts').innerHTML = item.order.map(function (oi) {
      return '<button type="button" class="quiz-opt" data-idx="' + oi + '">' + L(q.opts[oi]) + '</button>';
    }).join('');
    el('quiz-fb').hidden = true;
    el('quiz-next').hidden = true;
    el('quiz-next').textContent = quiz.i === QUIZ.length - 1 ? t('quizSeeResult') : t('quizNext');
    Array.prototype.forEach.call(el('quiz-opts').querySelectorAll('.quiz-opt'), function (b) {
      b.addEventListener('click', function () {
        var idx = parseInt(b.getAttribute('data-idx'), 10);
        item.answer = idx;
        Array.prototype.forEach.call(el('quiz-opts').querySelectorAll('.quiz-opt'), function (x) { x.disabled = true; });
        var correct = idx === q.answer;
        b.classList.add(correct ? 'correct' : 'wrong');
        if (!correct) {
          Array.prototype.forEach.call(el('quiz-opts').querySelectorAll('.quiz-opt'), function (x) {
            if (parseInt(x.getAttribute('data-idx'), 10) === q.answer) x.classList.add('correct');
          });
        }
        var fb = el('quiz-fb');
        fb.hidden = false;
        fb.textContent = (correct ? t('quizCorrect') : t('quizWrong')) + ' ' + L(q.fact);
        el('quiz-next').hidden = false;
      });
    });
  }
  function quizStart() {
    quiz = { i: 0, qs: QUIZ.map(function (q) { return { q: q, order: shuffle([0, 1, 2, 3]), answer: null }; }), started: true };
    el('quiz-start').hidden = true;
    el('quiz-result').hidden = true;
    el('quiz-body').hidden = false;
    quizShow();
  }
  function quizNext() {
    if (quiz.i < QUIZ.length - 1) { quiz.i++; quizShow(); return; }
    var score = quizScore(quiz.qs.map(function (x) { return x.answer; }));
    if (score > state.quizBest) { state.quizBest = score; save(); }
    el('quiz-body').hidden = true;
    el('quiz-result').hidden = false;
    el('quiz-score-line').textContent = t('quizScore') + ': ' + (state.lang === 'bn' ? bnDigits(String(score)) : score) + ' / ' + (state.lang === 'bn' ? bnDigits('8') : '8');
    el('quiz-best').textContent = (state.lang === 'bn' ? bnDigits(String(state.quizBest)) : state.quizBest) + ' / ' + (state.lang === 'bn' ? bnDigits('8') : '8');
  }

  // ---------- My Peyara ----------
  function renderMyPeyara() {
    el('my-title').textContent = t('myTitle');
    el('my-sub').textContent = t('mySub');
    el('my-fav-var-title').textContent = t('myFavVar');
    el('my-fav-rec-title').textContent = t('myFavRec');
    var favVars = VARIETIES.filter(function (v) { return state.favVarieties.indexOf(v.id) !== -1; });
    var favRecs = RECIPES.filter(function (r) { return state.favRecipes.indexOf(r.id) !== -1; });
    el('my-fav-var').innerHTML = favVars.map(function (v) { return '<span class="chip">' + L(v.name) + '</span>'; }).join('');
    el('my-fav-rec').innerHTML = favRecs.map(function (r) { return '<span class="chip">' + L(r.name) + '</span>'; }).join('');
    el('my-empty-favs').hidden = favVars.length + favRecs.length > 0;
    el('my-empty-favs').textContent = t('myEmptyFavs');
    el('my-notes-title').textContent = t('myNotesTitle');
    el('my-note-input').placeholder = t('myNotePh');
    el('my-note-add').textContent = t('myNoteAdd');
    el('my-notes').innerHTML = state.notes.map(function (nt, i) {
      return '<div class="note-row"><div><span>' + esc(nt.text) + '</span><span class="ndate">' + fmtDate(nt.date) + '</span></div>' +
        '<button type="button" class="del-btn" data-note="' + i + '">' + t('myNoteDelete') + '</button></div>';
    }).join('');
    el('my-notes-empty').hidden = state.notes.length > 0;
    el('my-notes-empty').textContent = t('myNotesEmpty');
    Array.prototype.forEach.call(el('my-notes').querySelectorAll('.del-btn'), function (b) {
      b.addEventListener('click', function () {
        state.notes.splice(parseInt(b.getAttribute('data-note'), 10), 1);
        save(); renderMyPeyara();
      });
    });
    el('my-data-title').textContent = t('myDataTitle');
    el('my-export').textContent = t('myExport');
    el('my-import').textContent = t('myImport');
    el('my-import-box').placeholder = t('myImportPh');
    el('my-erase').textContent = t('myErase');
    el('my-erase-label').textContent = t('myEraseLabel');
    el('my-erase-input').placeholder = t('myErasePh');
  }
  function addNote() {
    var v = el('my-note-input').value.trim();
    if (!v) { el('my-note-input').focus(); return; }
    state.notes.push({ id: 'n' + Date.now(), text: v.slice(0, 500), date: todayISO() });
    save();
    el('my-note-input').value = '';
    renderMyPeyara();
  }
  function doExport() {
    el('my-export-box').hidden = false;
    el('my-export-box').value = JSON.stringify({ app: KEY, state: state }, null, 2);
    el('my-exported').hidden = false;
    el('my-exported').textContent = t('myExported');
  }
  function doImport() {
    var raw = el('my-import-box').value.trim();
    var ok = false;
    try {
      var v = validateImport(JSON.parse(raw));
      if (v) { state = v; save(); ok = true; }
    } catch (e) { ok = false; }
    el('my-import-ok').hidden = !ok;
    el('my-import-bad').hidden = ok;
    if (ok) {
      el('my-import-ok').textContent = t('myImportOk');
      el('my-import-box').value = '';
      renderAll();
    } else {
      el('my-import-bad').textContent = t('myImportBad');
    }
  }
  function doErase() {
    if (el('my-erase-input').value.trim() !== 'DELETE') { el('my-erase-input').focus(); return; }
    state = JSON.parse(JSON.stringify(DEFAULTS));
    save();
    el('my-erase-input').value = '';
    el('my-erased').hidden = false;
    el('my-erased').textContent = t('myErased');
    renderAll();
  }

  function renderAll() {
    renderChrome(); renderGuide(); renderVarieties(); renderChecker();
    renderKitchen(); renderRecipes(); renderQuizHead(); renderMyPeyara();
  }

  el('lang-en').addEventListener('click', function () { state.lang = 'en'; save(); renderAll(); });
  el('lang-bn').addEventListener('click', function () { state.lang = 'bn'; save(); renderAll(); });
  el('var-search').addEventListener('input', renderVarieties);
  el('check-btn').addEventListener('click', doCheck);
  el('check-reset').addEventListener('click', resetCheck);
  el('calc-count').addEventListener('input', renderCalc);
  el('price-add').addEventListener('click', addPrice);
  el('rec-servings').addEventListener('change', renderRecipes);
  el('quiz-start').addEventListener('click', quizStart);
  el('quiz-next').addEventListener('click', quizNext);
  el('quiz-restart').addEventListener('click', quizStart);
  el('my-note-add').addEventListener('click', addNote);
  el('my-export').addEventListener('click', doExport);
  el('my-import').addEventListener('click', doImport);
  el('my-erase').addEventListener('click', doErase);

  renderAll();
})();
