// guava-bd smoke test - raw CDP over file:// (headless_shell).
// Usage: node tests/smoke.js [width] [height]
// Writes tests/smoke-<WxH>.png and prints PASS/FAIL lines + console errors.
const { execFile } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const W = parseInt(process.argv[2] || '1280', 10);
const H = parseInt(process.argv[3] || '900', 10);
const CHROME = process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell';
const PAGE = 'file:///home/hatch/workspace/muse-project-factory/builds/guava-bd/index.html';
const PORT = 9465 + (W === 390 ? 1 : 0);

function get(p) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
      let d = ''; r.on('data', c => d += c); r.on('end', () => res(d));
    }).on('error', rej);
  });
}
function wsConnect(url) {
  const crypto = require('crypto');
  const net = require('net');
  const u = new URL(url);
  const key = crypto.randomBytes(16).toString('base64');
  return new Promise((resolve, reject) => {
    const sock = net.connect(u.port, u.hostname, () => {
      sock.write(`GET ${u.pathname} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let buf = Buffer.alloc(0), hs = false, id = 0;
    const pending = new Map();
    const events = [];
    function send(method, params) {
      return new Promise((res2, rej2) => {
        const mid = ++id;
        pending.set(mid, { res: res2, rej: rej2 });
        const payload = Buffer.from(JSON.stringify({ id: mid, method, params: params || {} }));
        const mask = crypto.randomBytes(4);
        let header;
        if (payload.length < 126) header = Buffer.from([0x81, 0x80 | payload.length]);
        else if (payload.length < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 0xFE; header.writeUInt16BE(payload.length, 2); }
        else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 0xFF; header.writeBigUInt64BE(BigInt(payload.length), 2); }
        const masked = Buffer.from(payload);
        for (let i = 0; i < masked.length; i++) masked[i] ^= mask[i % 4];
        sock.write(Buffer.concat([header, mask, masked]));
      });
    }
    function parseFrames() {
      while (true) {
        if (buf.length < 2) return;
        const fin = buf[0] & 0x80, op = buf[0] & 0x0f;
        let len = buf[1] & 0x7f, off = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (buf.length < off + len) return;
        const payload = buf.slice(off, off + len);
        buf = buf.slice(off + len);
        if (op === 1) {
          try {
            const msg = JSON.parse(payload.toString());
            if (msg.id && pending.has(msg.id)) { pending.get(msg.id).res(msg); pending.delete(msg.id); }
            else if (msg.method) events.push(msg);
          } catch (e) { /* ignore */ }
        }
      }
    }
    sock.on('data', d => {
      buf = Buffer.concat([buf, d]);
      if (!hs) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx === -1) return;
        buf = buf.slice(idx + 4); hs = true;
        resolve({ send, events, close: () => sock.destroy() });
      } else parseFrames();
    });
    sock.on('error', reject);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const chrome = execFile(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--remote-debugging-port=${PORT}`, '--window-size=' + W + ',' + H, 'about:blank'
  ], () => {});
  let fails = 0;
  const fail = m => { fails++; console.log('FAIL - ' + m); };
  const ok = m => console.log('ok - ' + m);
  try {
    let targets = null;
    for (let i = 0; i < 30; i++) { await sleep(500); try { targets = JSON.parse(await get('/json')); break; } catch (e) {} }
    if (!targets) throw new Error('chrome did not start');
    const page = targets.find(t => t.type === 'page');
    const ws = await wsConnect(page.webSocketDebuggerUrl);
    await ws.send('Page.enable');
    await ws.send('Runtime.enable');
    await ws.send('Log.enable');
    await ws.send('Network.enable');
    await ws.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W <= 500 });
    await ws.send('Page.navigate', { url: PAGE });
    await sleep(2500);

    const evalJs = async expr => {
      const r = await ws.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text));
      return r.result && r.result.result ? r.result.result.value : undefined;
    };

    // 1. No console errors / failed requests
    const errs = ws.events.filter(e => (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') ||
      (e.method === 'Runtime.exceptionThrown'));
    if (errs.length) fail('console errors: ' + JSON.stringify(errs.slice(0, 3)));
    else ok('no console errors / exceptions');
    const failedReq = ws.events.filter(e => e.method === 'Network.loadingFailed' || (e.method === 'Log.entryAdded' && /Failed to load resource/.test(e.params.entry.text || '')));
    if (failedReq.length) fail('failed requests: ' + JSON.stringify(failedReq.slice(0, 2)));
    else ok('no failed requests');

    // 2. App mounted: hero stats 18,211/266,405/~200/10; 6 facts, 10 varieties,
    //    11 nutrition rows, 6 production rows, 5 market cards, 6 recipes, 3 districts
    const stats = await evalJs(`[...document.querySelectorAll('#stats .stat strong')].map(e=>e.textContent).join(',')`);
    if (stats !== '18,211,266,405,~200,10') fail('hero stats should be 18,211,266,405,~200,10, got ' + stats);
    else ok('hero stats 18,211/266,405/~200/10');
    const badge = await evalJs(`document.getElementById('hero-badge').textContent`);
    if (!/June/.test(badge) || !/In season|Off-season/.test(badge)) fail('hero badge should mention June and In/Off-season, got ' + badge); else ok('hero badge: ' + badge);
    const month = new Date().getMonth() + 1;
    const expectOff = month < 6 || month > 9;
    if (expectOff && !/Off-season/.test(badge)) fail('December should show Off-season badge, got ' + badge); else if (!expectOff && !/In season/.test(badge)) fail('peak month should show In season badge, got ' + badge); else ok('hero badge matches current month (' + month + ')');
    const facts = await evalJs(`document.querySelectorAll('#fact-grid .fact').length`);
    if (facts !== 6) fail('expected 6 fact cards, got ' + facts); else ok('6 fact cards rendered');
    const ftext = await evalJs(`document.getElementById('fact-grid').textContent`);
    if (!/18,211/.test(ftext) || !/266,405/.test(ftext) || !/228.3/.test(ftext)) fail('fact cards should carry 18,211 / 266,405 / 228.3'); else ok('fact cards carry verified numbers 18,211 / 266,405 / 228.3');
    if (!/BBS Yearbook 2025/.test(ftext)) fail('facts should cite BBS Yearbook 2025'); else ok('facts cite BBS Yearbook 2025');
    if (!/10,000 maunds/.test(ftext)) fail('facts should mention 10,000 maunds'); else ok('facts mention 10,000 maunds at Bhimruli');
    const vars = await evalJs(`document.querySelectorAll('#variety-grid .variety').length`);
    if (vars !== 10) fail('expected 10 variety cards, got ' + vars); else ok('10 variety cards rendered');
    const vtext = await evalJs(`document.getElementById('variety-grid').textContent`);
    if (!/Kazi Peyara/.test(vtext) || !/Swarupkathi/.test(vtext) || !/Thai Golden-8/.test(vtext)) fail('varieties should include Kazi Peyara, Swarupkathi, Thai Golden-8'); else ok('varieties include Kazi Peyara, Swarupkathi, Thai Golden-8');
    if (!/500 g/.test(vtext) || !/300\u2013600 g/.test(vtext)) fail('varieties should show fruit weights 500 g and 300-600 g'); else ok('varieties show fruit weights (500 g, 300-600 g)');
    const nut = await evalJs(`document.querySelectorAll('#nutrition-body tr').length`);
    if (nut !== 11) fail('expected 11 nutrition rows, got ' + nut); else ok('11 nutrition rows rendered');
    const nutText = await evalJs(`document.getElementById('nutrition-body').textContent`);
    if (!/228.3 mg/.test(nutText) || !/68 kcal/.test(nutText) || !/417 mg/.test(nutText)) fail('nutrition should show 68 kcal, 228.3 mg vitamin C, 417 mg potassium'); else ok('nutrition shows 68 kcal / 228.3 mg vitamin C / 417 mg potassium (USDA FDC 173044)');
    const prod = await evalJs(`document.querySelectorAll('#production-body tr').length`);
    if (prod !== 6) fail('expected 6 production rows, got ' + prod); else ok('6 production rows rendered');
    const prodText = await evalJs(`document.getElementById('production-body').textContent`);
    if (!/266,405 t/.test(prodText) || !/~664,000 t/.test(prodText) || !/7,656 t/.test(prodText)) fail('production should show 266,405 t / ~664,000 t / 7,656 t'); else ok('production shows BBS 266,405 t, DAE ~664,000 t, Nesarabad 7,656 t');
    const prodNote = await evalJs(`document.getElementById('production-note').textContent`);
    if (!/differ/.test(prodNote)) fail('production note should say the sources differ'); else ok('production note flags BBS/DAE difference');
    const market = await evalJs(`document.querySelectorAll('#market-panel .mini-card').length`);
    if (market !== 5) fail('expected 5 floating-market cards, got ' + market); else ok('5 floating-market cards rendered');
    const mtext = await evalJs(`document.getElementById('market-panel').textContent`);
    if (!/Kirtipasha/.test(mtext) || !/7,000/.test(mtext) || !/30 villages/.test(mtext)) fail('market panel should mention Kirtipasha, 7,000 orchards, 30 villages'); else ok('market panel: Kirtipasha canal, 7,000 orchards, 30 villages');
    const recs = await evalJs(`document.querySelectorAll('#recipe-grid .recipe').length`);
    if (recs !== 6) fail('expected 6 recipe cards, got ' + recs); else ok('6 recipe cards rendered');
    const recText = await evalJs(`document.getElementById('recipe-grid').textContent`);
    if (!/Peyara Bhorta/.test(recText) || !/Peyara Jelly/.test(recText) || !/Peyara Sorbot/.test(recText)) fail('recipes should include Bhorta, Jelly, Sorbot'); else ok('recipes include Peyara Bhorta, Peyara Jelly, Peyara Sorbot');
    if (!/home-cooking/.test(recText)) fail('recipes should carry author home-cooking note'); else ok('recipes carry author home-cooking note');
    const dists = await evalJs(`document.querySelectorAll('#regions .chip').length`);
    if (dists !== 3) fail('expected 3 district chips, got ' + dists); else ok('3 growing-district chips rendered (Jhalokati, Pirojpur, Barishal)');
    const guide = await evalJs(`document.getElementById('guide-what').textContent`);
    if (!/Psidium guajava/.test(guide) || !/Myrtaceae/.test(guide)) fail('guide should explain Psidium guajava / Myrtaceae'); else ok('guide explains Psidium guajava, Myrtaceae');
    const plant = await evalJs(`document.getElementById('planting').textContent`);
    if (!/May/.test(plant) || !/September/.test(plant) || !/23/.test(plant)) fail('planting should list May-September and 23-28C'); else ok('planting: May-September, 23-28C');
    const navs = await evalJs(`document.querySelectorAll('#main-nav a').length`);
    if (navs !== 7) fail('expected 7 nav links, got ' + navs); else ok('7 nav tabs rendered');

    // 3. Varieties: search 'kazi' -> 1, flesh pink -> 3, origin bau -> 4, clear -> 10
    await evalJs(`document.getElementById('var-search').value='kazi'; document.getElementById('var-search').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);
    const kz = await evalJs(`document.querySelectorAll('#variety-grid .variety').length`);
    if (kz !== 1) fail("search kazi should show 1 variety, got " + kz); else ok("search kazi -> 1 variety (Kazi Peyara)");
    await evalJs(`document.getElementById('var-search').value=''; document.getElementById('var-search').dispatchEvent(new Event('input')); 'x'`);
    await evalJs(`document.querySelector('[data-flesh="pink"]').click(); 'x'`);
    await sleep(200);
    const pk = await evalJs(`document.querySelectorAll('#variety-grid .variety').length`);
    if (pk !== 3) fail('pink flesh filter should show 3 varieties, got ' + pk); else ok('pink flesh filter -> 3 varieties (BARI-3, Ranga, Jelly)');
    await evalJs(`document.querySelector('[data-flesh="all"]').click(); 'x'`);
    await evalJs(`document.querySelector('[data-origin="bau"]').click(); 'x'`);
    await sleep(200);
    const bu = await evalJs(`document.querySelectorAll('#variety-grid .variety').length`);
    if (bu !== 4) fail('bau origin filter should show 4 varieties, got ' + bu); else ok('bau origin filter -> 4 BAU varieties');
    await evalJs(`document.querySelector('[data-origin="all"]').click(); 'x'`);
    await sleep(200);
    const al = await evalJs(`document.querySelectorAll('#variety-grid .variety').length`);
    if (al !== 10) fail('all filter should show 10 varieties, got ' + al); else ok('all filters -> 10 varieties');
    await evalJs(`document.getElementById('var-search').value='zzz'; document.getElementById('var-search').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);
    const nm = await evalJs(`document.getElementById('var-nomatch').hidden`);
    if (nm !== false) fail('no-match message should show for zzz'); else ok('no-match message shows for empty search');
    await evalJs(`document.getElementById('var-search').value=''; document.getElementById('var-search').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);

    // 4. Ripeness checker: all worst -> Too far; reset; all green -> Unripe; hints shown
    const hint = await evalJs(`document.querySelector('.check-hint').textContent`);
    if (!/daylight/.test(hint)) fail('checker should show per-check guidance, got ' + hint); else ok('checker shows per-check guidance');
    await evalJs(`for (let ci=0; ci<5; ci++) document.querySelector('input[data-ci="'+ci+'"][data-oi="2"]').click(); 'x'`);
    await evalJs(`document.getElementById('check-btn').click(); 'x'`);
    await sleep(300);
    const res1 = await evalJs(`document.getElementById('check-result').textContent`);
    if (!/Too far/.test(res1) || !/compost/i.test(res1)) fail('all worst should give Too far / compost, got ' + res1.slice(0, 150)); else ok('checker all worst -> Too far, compost');
    if (!/10 \/ 10/.test(res1)) fail('checker should show score 10 / 10, got ' + res1.slice(0, 150)); else ok('checker shows score 10 / 10');
    await evalJs(`document.getElementById('check-reset').click(); 'x'`);
    await sleep(200);
    await evalJs(`for (let ci=0; ci<5; ci++) document.querySelector('input[data-ci="'+ci+'"][data-oi="0"]').click(); 'x'`);
    await evalJs(`document.getElementById('check-btn').click(); 'x'`);
    await sleep(300);
    const res2 = await evalJs(`document.getElementById('check-result').textContent`);
    if (!/Unripe/.test(res2)) fail('all green should give Unripe, got ' + res2.slice(0, 150)); else ok('checker all green -> Unripe');
    await evalJs(`document.getElementById('check-reset').click(); 'x'`);
    await sleep(200);
    await evalJs(`for (let ci=0; ci<5; ci++) document.querySelector('input[data-ci="'+ci+'"][data-oi="1"]').click(); 'x'`);
    await evalJs(`document.getElementById('check-btn').click(); 'x'`);
    await sleep(300);
    const resMid = await evalJs(`document.getElementById('check-result').textContent`);
    if (!/Perfect now/.test(resMid) || !/5 \/ 10/.test(resMid)) fail('all middle should give Perfect now 5 / 10, got ' + resMid.slice(0, 150)); else ok('checker all middle -> Perfect now, 5 / 10');
    await evalJs(`document.getElementById('check-reset').click(); 'x'`);
    await sleep(200);
    await evalJs(`document.getElementById('check-btn').click(); 'x'`);
    await sleep(300);
    const res3 = await evalJs(`document.getElementById('check-result').textContent`);
    if (!/Answer all 5 checks/.test(res3)) fail('empty checker should prompt to answer all 5, got ' + res3.slice(0, 150)); else ok('empty checker prompts to answer all 5');

    // 5. Kitchen: servings calc 4 guavas -> 220 g / 150 / 502.3 / 11.9 / 917
    const calc = await evalJs(`document.getElementById('calc-results').textContent`);
    if (!/220 g/.test(calc) || !/150/.test(calc) || !/502.3/.test(calc) || !/11.9/.test(calc) || !/917/.test(calc)) fail('calc for 4 guavas should be 220 g / 150 / 502.3 / 11.9 / 917, got ' + calc); else ok('servings calc 4 guavas -> 220 g / 150 kcal / 502.3 mg vit C / 11.9 g fibre / 917 mg potassium');
    await evalJs(`document.getElementById('calc-count').value='12'; document.getElementById('calc-count').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);
    const calc12 = await evalJs(`document.getElementById('calc-results').textContent`);
    if (!/660 g/.test(calc12) || !/449/.test(calc12) || !/2,752/.test(calc12)) fail('calc for 12 guavas should be 660 g / 449 / 2,752, got ' + calc12); else ok('servings calc 12 guavas -> 660 g / 449 kcal / 2,752 mg potassium');
    await evalJs(`document.getElementById('calc-count').value='4'; document.getElementById('calc-count').dispatchEvent(new Event('input')); 'x'`);
    await sleep(200);

    // 6. Price notebook: valid row (2 kg, 120) -> per kg 60, per piece 3.3; invalid date -> error
    await evalJs(`document.getElementById('price-date').value='2026-12-01'; document.getElementById('price-market').value='Kawran Bazar'; document.getElementById('price-kg').value='2'; document.getElementById('price-total').value='120'; document.getElementById('price-add').click(); 'x'`);
    await sleep(300);
    const prow = await evalJs(`[...document.querySelectorAll('#price-body td')].map(e=>e.textContent).join('|')`);
    if (!/Kawran Bazar/.test(prow)) fail('price row should show Kawran Bazar, got ' + prow); else ok('price row added: Kawran Bazar');
    const cells = await evalJs(`[...document.querySelectorAll('#price-body td')].map(e=>e.textContent)`);
    if (cells[4] !== '60' || cells[5] !== '3.3') fail('per-kg should be 60 and per-piece 3.3, got ' + cells[4] + ' / ' + cells[5]); else ok('price math: per kg 60, per piece 3.3 (55 g per fruit)');
    const psum = await evalJs(`document.getElementById('price-summary').textContent`);
    if (!/120/.test(psum) || !/60/.test(psum)) fail('price summary should show total 120 and avg 60, got ' + psum); else ok('price summary: total spent 120, avg per kg 60');
    await evalJs(`document.getElementById('price-date').value=''; document.getElementById('price-market').value='X'; document.getElementById('price-kg').value='1'; document.getElementById('price-total').value='50'; document.getElementById('price-add').click(); 'x'`);
    await sleep(300);
    const pinv = await evalJs(`document.getElementById('price-invalid').hidden`);
    if (pinv !== false) fail('empty date should show the invalid-price message'); else ok('invalid price row shows validation message');
    const prow2 = await evalJs(`document.querySelectorAll('#price-body tr').length`);
    if (prow2 !== 1) fail('invalid row should not be added, got ' + prow2 + ' rows'); else ok('invalid price row rejected, still 1 row');

    // 7. Recipes: quick filter -> 4; scaler to 8 servings -> 8 guavas in Bhorta
    await evalJs(`document.querySelector('#rec-filters [data-filter="quick"]').click(); 'x'`);
    await sleep(200);
    const rq = await evalJs(`document.querySelectorAll('#recipe-grid .recipe').length`);
    if (rq !== 4) fail('quick filter should show 4 recipes, got ' + rq); else ok('quick filter -> 4 recipes');
    await evalJs(`document.querySelector('#rec-filters [data-filter="all"]').click(); 'x'`);
    await sleep(200);
    await evalJs(`document.getElementById('rec-servings').value='8'; document.getElementById('rec-servings').dispatchEvent(new Event('change')); 'x'`);
    await sleep(300);
    const scaled = await evalJs(`document.querySelector('#recipe-grid .recipe ul').textContent`);
    if (!/8 pieces ripe guavas/.test(scaled)) fail('8 servings should scale Bhorta to 8 guavas, got ' + scaled.slice(0, 120)); else ok('recipe scaler 8 servings -> 8 ripe guavas in Bhorta');
    await evalJs(`document.getElementById('rec-servings').value='4'; document.getElementById('rec-servings').dispatchEvent(new Event('change')); 'x'`);
    await sleep(200);

    // 8. Quiz: start, Q1 correct (266,405 tonnes), fact shows Correct, advance to Q2
    await evalJs(`document.getElementById('quiz-start').click(); 'x'`);
    await sleep(300);
    const q1 = await evalJs(`document.querySelector('#quiz .quiz-q').textContent`);
    if (!/Question 1/.test(q1) || !/How much guava/.test(q1)) fail('quiz should start at Q1 about 2024-25 production, got ' + q1); else ok('quiz starts at question 1 (2024-25 production)');
    await evalJs(`[...document.querySelectorAll('#quiz .quiz-opt')].find(b=>b.textContent.trim()==='266,405 tonnes').click(); 'x'`);
    await sleep(300);
    const qfb = await evalJs(`document.querySelector('#quiz .quiz-fb').textContent`);
    if (!/Correct/.test(qfb) || !/266,405/.test(qfb)) fail('quiz correct answer should show Correct + 266,405, got ' + qfb); else ok('quiz correct answer shows fact (266,405 tonnes)');
    await evalJs(`document.getElementById('quiz-next').click(); 'x'`);
    await sleep(300);
    const q2 = await evalJs(`document.querySelector('#quiz .quiz-q').textContent`);
    if (!/Question 2/.test(q2)) fail('quiz should advance to question 2, got ' + q2); else ok('quiz advances to question 2');

    // 9. My Peyara: favourite Kazi, add a note, export contains guava-bd
    await evalJs(`document.querySelector('.star[data-var="kazi"]').click(); 'x'`);
    await sleep(300);
    const fav = await evalJs(`document.getElementById('my-fav-var').textContent`);
    if (!/Kazi Peyara/.test(fav)) fail('favourite Kazi should appear in My Peyara, got ' + fav); else ok('favourite Kazi Peyara appears in My Peyara');
    await evalJs(`document.getElementById('my-note-input').value='Family likes Kazi best'; document.getElementById('my-note-add').click(); 'x'`);
    await sleep(300);
    const note = await evalJs(`document.getElementById('my-notes').textContent`);
    if (!/Family likes Kazi best/.test(note)) fail('note should appear, got ' + note); else ok('note added in My Peyara');
    await evalJs(`document.getElementById('my-export').click(); 'x'`);
    await sleep(300);
    const exp = await evalJs(`document.getElementById('my-export-box').value`);
    if (!/guava-bd/.test(exp) || !/kazi/.test(exp)) fail('export should contain guava-bd and kazi'); else ok('export JSON contains guava-bd + kazi favourite');
    await evalJs(`document.getElementById('my-import-box').value='{"app":"banana-bd","state":{}}'; document.getElementById('my-import').click(); 'x'`);
    await sleep(300);
    const impBad = await evalJs(`document.getElementById('my-import-bad').hidden`);
    if (impBad !== false) fail('wrong-app import should show the bad-import message'); else ok('wrong-app import rejected with message');

    // 10. Language toggle to Bangla: tagline, stats digits, variety text
    await evalJs(`document.getElementById('lang-bn').click(); 'x'`);
    await sleep(400);
    const bnT = await evalJs(`document.querySelector('.tag').textContent`);
    if (!/\u0985\u09AB\u09B2\u09BE\u0987\u09A8/.test(bnT)) fail('Bangla toggle did not translate tagline: ' + bnT); else ok('Bangla toggle translates UI');
    const bnStat = await evalJs(`document.querySelector('#stats .stat strong').textContent`);
    if (!/[\u09E6-\u09EF]/.test(bnStat)) fail('Bengali digits expected in stats, got ' + bnStat); else ok('Bengali digits shown in stats');
    const bnVar = await evalJs(`document.querySelector('#variety-grid .variety h4').textContent`);
    if (!/\u0995\u09BE\u099C\u09C0/.test(bnVar)) fail('Bangla variety name expected, got ' + bnVar); else ok('Bangla variety name shown (Kazi)');
    const bnBadge = await evalJs(`document.getElementById('hero-badge').textContent`);
    if (!/\u09AE\u09CC\u09B8\u09C1\u09AE/.test(bnBadge)) fail('Bangla hero badge expected, got ' + bnBadge); else ok('Bangla hero badge shown');
    await evalJs(`document.getElementById('lang-en').click(); 'x'`);
    await sleep(400);

    // 11. Persistence: favourite + note + price survive reload
    await ws.send('Page.navigate', { url: PAGE });
    await sleep(2000);
    const persisted = await evalJs(`document.getElementById('my-fav-var').textContent`);
    if (!/Kazi Peyara/.test(persisted)) fail('favourite Kazi should persist after reload, got ' + persisted); else ok('favourite persists after reload');
    const pnote = await evalJs(`document.getElementById('my-notes').textContent`);
    if (!/Family likes Kazi best/.test(pnote)) fail('note should persist after reload'); else ok('note persists after reload');
    const pprice = await evalJs(`document.querySelectorAll('#price-body tr').length`);
    if (pprice !== 1) fail('price row should persist after reload, got ' + pprice); else ok('price row persists after reload');
    await evalJs(`localStorage.clear(); 'x'`);

    // 12. No network requests: only file:// resources
    const reqs = ws.events.filter(e => e.method === 'Network.requestWillBeSent');
    const nonFile = reqs.filter(e => !(e.params.request.url || '').startsWith('file://') && !(e.params.request.url || '').startsWith('data:'));
    if (nonFile.length) fail('non-file requests: ' + JSON.stringify(nonFile.slice(0, 2).map(e => e.params.request.url)));
    else ok('zero non-file network requests (' + reqs.length + ' file:// requests seen)');

    // 13. No horizontal overflow
    const overflow = await evalJs(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
    if (overflow > 1) fail('horizontal overflow: ' + overflow + 'px at width ' + W);
    else ok('no horizontal overflow at width ' + W);

    // Screenshot
    const shot = await ws.send('Page.captureScreenshot', { format: 'png' });
    const out = path.join(__dirname, 'smoke-' + W + 'x' + H + '.png');
    fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
    console.log('screenshot: ' + out);
    ws.close();
  } catch (e) {
    fail('harness error: ' + e.message);
  } finally {
    chrome.kill();
  }
  console.log(fails === 0 ? '\nSMOKE PASS' : '\nSMOKE FAIL (' + fails + ' failures)');
  process.exit(fails === 0 ? 0 : 1);
})();
