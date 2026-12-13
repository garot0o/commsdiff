history.scrollRestoration = 'manual';
const V = 10; // bump when audio files change, so browsers don't replay old clips
const D = window.D;
const app = document.getElementById('app'), root = document.documentElement;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ACCENT = {cs2:'#D4B46A',valorant:'#CE7E87',apex:'#6EB3A8',overwatch:'#CF9468',rivals:'#9D8BC7',basics:'#7DA4C9',about:'#D8B46A'};
const MEANING = {One:'Один',Two:'Двое',Three:'Трое',Last:'Последний',Palace:'на паласе','B apps':'на квартирах B',Mid:'на миде',Long:'на лонге',Window:'в окне',Low:'мало ХП',Lit:'подбит','One AWP':'один со снайперкой','Smoke up':'смоук стоит',Rushing:'идут рашем','Fall back':'отходим',Push:'давим',Rotate:'перетягиваемся',Hold:'держим позицию','A main':'на A мейне','B long':'на B лонге',Heaven:'на хевене',Garage:'в гараже','Hit 90':'попал на 90','No dash':'рывка нет','Op up':'есть Оператор','No util':'умений нет','Ult ready':'ульта готова','60':'60 градусов','150':'150 градусов','240':'240 градусов','330':'330 градусов',Cracked:'щит сломан','One shot':'на один выстрел',Knocked:'нокнут','High ground':'на высоте','Push now':'давим сейчас',Reset:'отходим и лечимся','Take high ground':'занимаем высоту'};
const COL_RU = {'How many':'Сколько','Where':'Где',"What's happening":'Что происходит','What we do':'Что делаем'};

/* settings, kept in localStorage when it is available */
const store = {get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const systemCalm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let saved = {}; try { saved = JSON.parse(store.get('cd-settings')) || {}; } catch (e) {}
const cfg = {anim: typeof saved.anim === 'boolean' ? saved.anim : !systemCalm, vol: typeof saved.vol === 'number' ? saved.vol : .85};
const saveCfg = () => store.set('cd-settings', JSON.stringify(cfg));
const setBtn = document.getElementById('setBtn'), setPanel = document.getElementById('setPanel'), motionTip = document.getElementById('motionTip');
function applyFx() {
  root.classList.toggle('calm', !cfg.anim);
  if (lenis) lenis.options.smoothWheel = cfg.anim;
  document.getElementById('optAnim').checked = cfg.anim;
  document.getElementById('optVol').value = Math.round(cfg.vol * 100);
  document.getElementById('volVal').textContent = Math.round(cfg.vol * 100) + '%';
  if (cur) cur.volume = cfg.vol;
  motionTip.hidden = cfg.anim || !systemCalm || saved.anim !== undefined;
}
function panelOpen(on, refocus = true) {
  setPanel.hidden = !on; setBtn.setAttribute('aria-expanded', on);
  if (on) document.getElementById('optAnim').focus(); else if (refocus) setBtn.focus();
}
setBtn.onclick = () => panelOpen(setPanel.hidden);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !setPanel.hidden) panelOpen(false); });
document.addEventListener('pointerdown', e => { if (!setPanel.hidden && !setPanel.contains(e.target) && !setBtn.contains(e.target)) panelOpen(false, false); });
document.getElementById('optAnim').onchange = e => { cfg.anim = e.target.checked; saved.anim = cfg.anim; saveCfg(); applyFx(); };
document.getElementById('optVol').oninput = e => { cfg.vol = e.target.value / 100; saveCfg(); applyFx(); };
document.getElementById('tipOn').onclick = () => { cfg.anim = true; saved.anim = true; saveCfg(); applyFx(); };
document.getElementById('tipOff').onclick = () => { saved.anim = false; cfg.anim = false; saveCfg(); applyFx(); };

/* smooth scrolling and the progress bar */
const lenis = window.Lenis ? new Lenis({duration: 1.05, smoothWheel: cfg.anim, easing: t => 1 - Math.pow(1 - t, 3)}) : null;
const bar = document.getElementById('bar'), toTop = document.getElementById('toTop');
toTop.onclick = () => { lenis && cfg.anim ? lenis.scrollTo(0, {duration: .7, force: true}) : (lenis ? lenis.scrollTo(0, {immediate: true, force: true}) : scrollTo({top: 0, behavior: 'instant'})); };
function frame(t) {
  if (lenis) lenis.raf(t);
  const h = document.documentElement.scrollHeight - innerHeight, y = scrollY;
  bar.style.transform = `scaleX(${h > 0 ? Math.min(1, y / h) : 0})`;
  toTop.classList.toggle('on', y > innerHeight * .6);
  drawBriefing(); drawMic();
  requestAnimationFrame(frame);
}
function scrollTo2(el) { lenis ? lenis.scrollTo(el, cfg.anim ? {offset: -14, duration: 1.25} : {offset: -14, immediate: true, force: true}) : el.scrollIntoView(); }

/* audio: pre-rendered neural clips, browser speech only as a fallback */
let cur = null, curBtn = null, queue = [];
function stop() { if (cur) { cur.onerror = cur.onended = null; cur.pause(); cur = null; } queue = []; try { speechSynthesis.cancel(); } catch (e) {} if (curBtn) { curBtn.classList.remove('playing'); curBtn = null; } }
function speakNext() {
  if (!queue.length) { cur = null; if (curBtn) curBtn.classList.remove('playing'); curBtn = null; return; }
  const t = queue.shift(), a = new Audio('audio/' + D.slug(t) + '.mp3?v=' + V);
  cur = a; a.volume = cfg.vol;
  a.onended = speakNext;
  const fail = () => { if (a !== cur) return; try { const u = new SpeechSynthesisUtterance(D.say[t] || t); u.lang = 'en-US'; u.volume = cfg.vol; u.onend = speakNext; speechSynthesis.speak(u); } catch (e) { speakNext(); } };
  a.onerror = fail;
  a.play().catch(e => { if (e.name !== 'AbortError') fail(); });
}
function play(parts, btn) { stop(); queue = [].concat(parts); curBtn = btn || null; if (btn) btn.classList.add('playing'); speakNext(); }
const sticker = (t, extra = '') => `<button class="st" data-say="${esc(t)}" ${extra} aria-label="Hear: ${esc(t)}"><i><b></b><b></b><b></b></i>${esc(t)}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) play(b.dataset.say, b); });

/* reveal on scroll with a gentle stagger, split big titles into letters */
let io;
function reveal() { if (io) io.disconnect(); io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -7% 0px', threshold: .08});
  document.querySelectorAll('[data-r]').forEach(el => { const sib = [...el.parentElement.children].filter(c => c.hasAttribute('data-r')); el.style.setProperty('--d', Math.min(sib.indexOf(el), 8) * .06 + 's'); io.observe(el); }); }
const letters = s => { let n = 0; return s.split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="ltr" style="--d:${(.08 + n++ * .038).toFixed(3)}s">${esc(c)}</span>`).join('')}</span>`).join(' '); };

/* clean instant routing */
const GAMES = Object.keys(D.games);
document.getElementById('nav').innerHTML = GAMES.map(k => `<a href="#/${k}">${D.games[k].name}</a>`).join('') + '<a href="#/basics">Basics</a>';
function draw() {
  const k = location.hash.replace(/^#\/?/, '');
  stop();
  root.dataset.g = D.games[k] ? k : k === 'basics' || k === 'about' ? k : 'home';
  if (D.games[k]) game(k); else if (k === 'basics') basics(); else if (k === 'about') about(); else home();
  document.querySelectorAll('#nav a').forEach(a => a.getAttribute('href') === '#/' + k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (lenis) lenis.scrollTo(0, {immediate: true, force: true}); scrollTo({top: 0, behavior: 'instant'});
  reveal();
}
addEventListener('hashchange', draw);

/* numbers shown on the site, always counted from the data */
function siteStats() {
  const phrases = new Set(); let maps = 0, quizzes = 0;
  Object.values(D.games).forEach(g => { g.groups.forEach(x => x.items.forEach(i => phrases.add(i[0]))); (g.fixes || []).forEach(f => phrases.add(f[1])); (g.sayit || []).forEach(w => phrases.add(w[0])); maps += (g.maps || []).length; quizzes += g.quiz.length; });
  D.chat.forEach(i => phrases.add(i[0])); D.survival.forEach(i => phrases.add(i[0])); D.hero.forEach(h => phrases.add(h[0]));
  return {games: Object.keys(D.games).length, maps, phrases: phrases.size, phrasesLabel: Math.floor(phrases.size / 10) * 10 + '+', quizzes};
}
const MENU = [['cs2','CS2','Places and money','Места и деньги'],['valorant','Valorant','Used abilities','Потраченные умения'],['apex','Apex','Degrees and height','Градусы и высота'],['overwatch','Overwatch','Tracking ultimates','Трекинг ульт'],['rivals','Marvel Rivals','Tracking ultimates','Трекинг ульт'],['basics','Basics','The call formula','Формула колла']];

/* briefing: a folded realistic tactical map opens while you scroll and activates its radar HUD */
const MARKS = [['A main', 54.0, 20.5], ['Mid', 50.6, 48.0], ['B apps', 19.5, 44.5], ['Heaven', 78.1, 9.8]];
const CAPS = [['In ranked you have one second', 'В ранкеде у вас одна секунда'], ['Name the place', 'Назовите место'], ['Say the number', 'Назовите число']];
const panel = () => `<div class="pf"><i class="shd"></i></div><div class="pb"><i class="shd"></i></div>`;
function briefingHtml() {
  const ticks = [...Array(24)].map((_, i) => {
    const a = i * 15 * Math.PI / 180, r1 = i % 6 === 0 ? 226 : 234, r2 = 244;
    return `<line x1="${400 + r1 * Math.sin(a)}" y1="${300 - r1 * Math.cos(a)}" x2="${400 + r2 * Math.sin(a)}" y2="${300 - r2 * Math.cos(a)}"/>`;
  }).join('');
  return `<section class="brief" id="brief" aria-label="Tactical briefing map">
    <div class="bstage" data-overflow>
      <div class="bcap">${CAPS.map((c, i) => `<p class="cp" data-c="${i}">${c[0]}<span>${c[1]}</span></p>`).join('')}<button class="plain bbtn" id="brBuild">Build a call <span>Собрать колл</span></button></div>
      <div class="bwrap"><div class="bmap" id="bmap">
        <div class="pn bl">${panel()}</div>
        <div class="pn br wing" id="wingB">${panel()}</div>
        <div class="flap" id="flap"><div class="pn tl">${panel()}</div><div class="pn tr wing" id="wingT">${panel()}</div></div>
        <div class="glarebox"><i class="crease" id="glint"></i><i class="band" id="glare"></i></div>
        <div class="radar" id="radar"><i class="sweep" id="sweep"></i><svg viewBox="0 0 800 600" preserveAspectRatio="none" aria-hidden="true">
          <g stroke="#7AB89E" stroke-opacity=".22" stroke-width="1" fill="none">
            <line x1="400" y1="0" x2="400" y2="600" stroke-dasharray="4 8"/>
            <line x1="0" y1="300" x2="800" y2="300" stroke-dasharray="4 8"/>
          </g>
          <g stroke="#7AB89E" stroke-opacity=".46" stroke-width="1.25" fill="none">
            <circle cx="400" cy="300" r="115"/>
            <circle cx="400" cy="300" r="240"/>
            <circle cx="400" cy="300" r="365" stroke-opacity=".28"/>
            ${ticks}
          </g>
          <g stroke="#7AB89E" stroke-opacity=".65" stroke-width="2" fill="none">
            <path d="M18 42V18h24M758 18h24v24M18 558v24h24M758 582h24v-24"/>
          </g>
        </svg></div>
        ${MARKS.map((m, i) => `<button class="mk" data-m="${i}" data-say="${m[0]}" style="left:${m[1]}%;top:${m[2]}%" aria-label="Hear: ${m[0]}">${m[0]}</button>`).join('')}
      </div></div>
    </div>
  </section>`;
}
let brief = null, briefLast = -1;
function initBriefing() {
  brief = document.getElementById('brief'); briefLast = -1;
  const el = id => document.getElementById(id);
  Object.assign(brief, {m: el('bmap'), flap: el('flap'), wb: el('wingB'), wt: el('wingT'), glare: el('glare'), glint: el('glint'), radar: el('radar'), sweep: el('sweep'), btn: el('brBuild'),
    caps: [...brief.querySelectorAll('.cp')], marks: [...brief.querySelectorAll('.mk')], shFlap: [...el('flap').querySelectorAll('.shd')], shWing: [...brief.querySelectorAll('.wing .shd')]});
  brief.btn.onclick = () => scrollTo2(document.getElementById('bld'));
}
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function drawBriefing() {
  if (!brief || !brief.isConnected) return;
  const r = brief.getBoundingClientRect(), range = r.height - innerHeight;
  const p = !cfg.anim ? 1 : range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 1;
  const small = innerWidth <= 860, key = p.toFixed(4) + small + cfg.anim;
  brief.sweep.classList.toggle('live', cfg.anim && p > .5 && r.bottom > 0 && r.top < innerHeight);
  if (key === briefLast) return; briefLast = key;
  const fl = easeIO(seg(p, .02, small ? .42 : .24)), wi = small ? 1 : easeIO(seg(p, .22, .46));
  brief.flap.style.transform = `rotateX(${-180 * (1 - fl)}deg)`;
  brief.wb.style.transform = brief.wt.style.transform = `rotateY(${-180 * (1 - wi)}deg)`;
  const g = seg(p, .44, .6), tilt = Math.sin(Math.PI * g);
  brief.m.style.transform = `translate(${25 * (1 - wi) * (small ? 0 : 1)}%,${-25 * (1 - fl)}%) rotateX(${16 * (1 - fl) + 2.2 * tilt}deg) rotateY(${-2.6 * Math.sin(2 * Math.PI * g)}deg) rotateZ(${-3 * (1 - wi)}deg) scale(${.92 + .08 * fl})`;
  const fs = Math.sin(Math.PI * fl) * .5, ws = Math.sin(Math.PI * wi) * .5;
  brief.shFlap.forEach(e => { e.style.opacity = fs; }); brief.shWing.forEach(e => { e.style.opacity = Math.max(ws, e.closest('.flap') ? fs : 0); });
  const lit = g > 0 && g < 1, x = -70 + 240 * g;
  brief.glare.style.transform = `translateX(${x - 50}%) skewX(-14deg)`; brief.glare.style.opacity = lit ? tilt ** .6 : 0;
  brief.glint.style.opacity = lit ? tilt ** .6 : 0;
  if (lit) brief.glint.style.setProperty('--x', x + '%');
  brief.radar.style.opacity = seg(p, .58, .68);
  brief.marks.forEach((m, i) => m.classList.toggle('on', p >= .66 + i * .06));
  const c = p < .36 ? 0 : p < .68 ? 1 : 2;
  brief.caps.forEach((e, i) => e.classList.toggle('on', !cfg.anim || i === c));
  brief.btn.classList.toggle('on', p >= .9);
}

/* scroll-scrubbed headset video: 72 preloaded WebP frames rendered to canvas at 60 fps */
const MIC_N = 72;
const micImgs = new Array(MIC_N);
let micPreloaded = false;
function preloadMic() {
  if (micPreloaded) return; micPreloaded = true;
  const loadIdx = i => {
    if (micImgs[i]) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { if (mic && i === Math.round(micCur)) renderMicFrame(i); };
    img.src = `frames/mic-${String(i).padStart(2, '0')}.webp?v=15`;
    micImgs[i] = img;
  };
  // Load first & last frame immediately, then interleaved passes for instant scrubbing
  loadIdx(0); loadIdx(MIC_N - 1);
  [4, 2, 1].forEach((step, pass) => {
    setTimeout(() => { for (let i = 0; i < MIC_N; i += step) loadIdx(i); }, pass * 140);
  });
}
const MIC_STEPS = [
  ['Most players stay muted', 'Not because they can\'t play — because they hesitate in English.', 'Не потому что не умеют играть, а потому что боятся ошибиться на английском.'],
  ['Four words. Two seconds.', 'Top teams don\'t use textbook grammar — just short, factual calls.', 'Сильные команды не строят длинные фразы — только короткие коллы по делу.'],
  ['Unmute. Give the call.', 'Press play to hear how clean a real call sounds, then build your own below.', 'Нажмите, чтобы послушать, как звучит реальный колл, а ниже соберите свой.']
];
const MIC_STATUS = ['MIC MUTED', 'PUSH TO TALK', 'MIC LIVE'];
function micHtml() {
  return `<section class="mics" id="mic" aria-label="Voice comms animation">
    <div class="mstage">
      <div class="mvis" id="micVis"><canvas id="micCv" width="1024" height="576" aria-label="Esports headset microphone lowering into active position"></canvas></div>
      <div class="mcopy">
        <span class="mpill" id="micPill" data-s="0"><i></i><span id="micStat">MIC MUTED</span></span>
        <div class="mtext">${MIC_STEPS.map((s, i) => `<p class="mcp" data-ms="${i}"><b>${s[0]}</b><span>${s[1]}</span><small>${s[2]}</small></p>`).join('')}</div>
        <div class="mact" id="micAct">${sticker('Last palace, low')}<button class="plain" id="micBuild">Build a call <span>Собрать колл</span></button></div>
        <div class="mprog" aria-hidden="true"><i id="micProg"></i></div>
      </div>
    </div>
  </section>`;
}
let mic = null, micCur = 0, micDrawn = -1, micStateLast = -1;
function renderMicFrame(idx) {
  if (!mic || !mic.ctx) return;
  let img = micImgs[idx];
  if (!img || !img.complete || !img.naturalWidth) {
    // Fall back to nearest already-loaded frame while streaming
    for (let d = 1; d < MIC_N; d++) {
      const a = micImgs[idx - d], b = micImgs[idx + d];
      if (a && a.complete && a.naturalWidth) { img = a; break; }
      if (b && b.complete && b.naturalWidth) { img = b; break; }
    }
  }
  if (!img || !img.complete || !img.naturalWidth) return;
  mic.ctx.drawImage(img, 0, 0, mic.cv.width, mic.cv.height);
  micDrawn = idx;
}
function initMic() {
  mic = document.getElementById('mic');
  const cv = document.getElementById('micCv');
  Object.assign(mic, {
    cv, ctx: cv.getContext('2d'), vis: document.getElementById('micVis'),
    pill: document.getElementById('micPill'), stat: document.getElementById('micStat'),
    caps: [...mic.querySelectorAll('.mcp')], act: document.getElementById('micAct'),
    prog: document.getElementById('micProg')
  });
  document.getElementById('micBuild').onclick = () => scrollTo2(document.getElementById('bld'));
  micCur = cfg.anim ? 0 : MIC_N - 1; micDrawn = -1; micStateLast = -1;
  preloadMic();
  renderMicFrame(Math.round(micCur));
}
function drawMic() {
  if (!mic || !mic.isConnected) return;
  const r = mic.getBoundingClientRect(), range = r.height - innerHeight;
  const p = !cfg.anim ? 1 : range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 1;
  const target = p * (MIC_N - 1);
  micCur = !cfg.anim ? target : micCur + (target - micCur) * .24;
  if (Math.abs(target - micCur) < .05) micCur = target;
  const idx = Math.min(MIC_N - 1, Math.max(0, Math.round(micCur)));
  if (idx !== micDrawn) renderMicFrame(idx);
  mic.prog.style.transform = `scaleX(${p.toFixed(4)})`;
  const s = !cfg.anim ? 2 : p < .36 ? 0 : p < .72 ? 1 : 2;
  if (s !== micStateLast) {
    micStateLast = s;
    mic.pill.dataset.s = s;
    mic.stat.textContent = MIC_STATUS[s];
    mic.caps.forEach((el, i) => el.classList.toggle('on', i === s));
    mic.act.classList.toggle('on', s === 2);
    mic.vis.classList.toggle('live', s === 2);
  }
}

/* home */
function home() {
  document.title = 'Comms Diff: English callouts for competitive games';
  const line = 'There is one enemy on the balcony and he has very little health.';
  const ticker = D.hero.concat(D.games.cs2.groups[1].items.slice(0, 3).map(i => [i[0], '', i[1]]), D.games.apex.groups[1].items.slice(0, 2).map(i => [i[0], '', i[1]]));
  const tick = ticker.map(h => `<span><b>${esc(h[0])}</b><em>${esc(h[2])}</em></span>`).join('');
  const st = siteStats();
  app.innerHTML = `
  <section class="menu">
    <div class="mhead"><h1 aria-label="Speak ranked">${letters('Speak ranked')}</h1><p class="what">Short English callouts for Russian-speaking players<span class="ru">Короткие английские коллауты для русскоязычных игроков</span></p></div>
    <nav class="mlist" aria-label="Main menu">
      ${MENU.map(m => `<a class="mi" data-r style="--c:${ACCENT[m[0]]}" href="#/${m[0]}"><b>${m[1]}</b><span>${m[2]}<em>${m[3]}</em></span></a>`).join('')}
      <button class="mi sm" data-r style="--c:var(--amber)" id="toBuild"><b>Build a call</b><span>Four parts, one second<em>Четыре части, одна секунда</em></span></button>
      <a class="mi sm" data-r style="--c:var(--phosphor)" href="#/about"><b>Patch notes</b><span>Research &amp; about<em>Исследование и о проекте</em></span></a>
    </nav>
    <div class="scene" id="board"><p class="hint"><span class="mouse">Drag the stickers around. </span>Tap one to hear it.<span class="ru"><span class="mouse">Двигайте наклейки мышкой. </span>Нажмите, чтобы услышать и увидеть перевод.</span></p></div>
    <aside class="pcard" aria-label="Site statistics"><p class="pname">Player card<span>Карточка игрока</span></p><dl>
      <div><dt>games<small>игр</small></dt><dd>${st.games}</dd></div><div><dt>maps<small>карт</small></dt><dd>${st.maps}</dd></div><div><dt>voiced phrases<small>фраз с озвучкой</small></dt><dd>${st.phrasesLabel}</dd></div><div><dt>quiz questions<small>вопросов в квизах</small></dt><dd>${st.quizzes}</dd></div></dl></aside>
    <a class="ver" href="#/about">v2.2 · patch notes</a>
  </section>
  ${briefingHtml()}
  ${micHtml()}
  <div class="mq" aria-hidden="true"><div>${tick}${tick}</div></div>
  <section class="band" id="slowS"><p class="slowcap" data-r>You have about one second before the moment is gone. School English needs more than that.<span class="ru">У вас есть примерно секунда, потом момент упущен. Школьному английскому нужно больше.</span></p>
    <p class="slow" id="slow">${line.split(' ').map(w => `<span>${w}</span>`).join(' ')}</p>
    <p class="slowru">«На балконе один враг, и у него очень мало здоровья». Так правильно, но слишком долго.</p>
    <div class="fast" id="fast">${sticker('Last palace, low')}<p>Same information. Your team hears it in time.<span class="ru">«Последний на паласе, мало ХП». Смысл тот же, а команда успевает услышать.</span></p></div></section>
  <section class="band" style="padding-top:0"><div class="panel" id="bld" data-r></div></section>`;
  heroStickers(); builder('cs2', document.getElementById('bld'));
  document.getElementById('toBuild').onclick = () => scrollTo2(document.getElementById('bld'));
  initBriefing(); initMic();
  const words = [...document.querySelectorAll('#slow span')];
  new IntersectionObserver((en, o) => { if (!en[0].isIntersecting) return; o.disconnect();
    words.forEach((w, i) => setTimeout(() => w.classList.add('gone'), 500 + i * 140));
    setTimeout(() => document.getElementById('fast')?.classList.add('on'), 500 + words.length * 140 + 180);
  }, {threshold: .5}).observe(document.getElementById('slow'));
}
const SPOTS = [[.40,.0,-2.5],[.74,.03,2.5],[.08,.54,2],[.67,.27,-3],[.36,.26,-1.5],[.54,.56,3.5],[.01,.02,3],[.02,.28,-3],[.76,.55,-2]];
function heroStickers() {
  const b = document.getElementById('board'); let z = 10;
  D.hero.forEach(([t, g, ru], i) => {
    const [x, y, r] = SPOTS[i], d = document.createElement('div');
    d.className = 'ht'; d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-label', `${t}, ${g}. Hear it and see the translation`);
    d.style.cssText = `left:${x*100}%;top:${y*100}%;--r:${r}deg;--bob:${8 + (i % 4) * 1.4}s`;
    d.innerHTML = `<span class="flo" style="animation-delay:-${i * 1.1}s"><span class="in"><span class="fc">${esc(t)}<small>${g}</small></span><span class="fc bk">${esc(ru)}</span></span></span>`;
    b.append(d);
    setTimeout(() => d.classList.add('on'), 200 + i * 105);
    let sx, sy, ox = 0, oy = 0, moved = false, down = false;
    const tap = () => { d.classList.toggle('flip'); d.classList.contains('flip') ? play(t) : stop(); };
    d.addEventListener('pointerdown', e => { down = true; sx = e.clientX; sy = e.clientY; moved = false; if (e.pointerType === 'mouse') { d.setPointerCapture(e.pointerId); d.classList.add('drag'); d.style.zIndex = ++z; d.style.transition = 'transform .12s linear,opacity .7s'; } });
    d.addEventListener('pointermove', e => { if (!d.classList.contains('drag')) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.hypot(dx, dy) > 4) moved = true; d.style.transform = `translate(${ox+dx}px,${oy+dy}px) rotate(${r + dx/60}deg) scale(1.04)`; });
    const up = e => { if (!down) return; down = false; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (d.classList.contains('drag')) { d.classList.remove('drag'); if (moved) { ox += dx; oy += dy; } d.style.transition = 'transform .85s var(--glide)'; d.style.transform = `translate(${ox}px,${oy}px) rotate(${r}deg)`; }
      if (!moved && Math.hypot(dx, dy) < 10) tap(); };
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', () => { down = false; d.classList.remove('drag'); });
    d.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
  });
}

/* call builder */
function builder(start, host) {
  host.innerHTML = `<div class="bhead"><div><h2>Build a call</h2><p>Four short pieces in the same order, every time. Pick one from each column and listen.<span class="ru">Соберите колл: четыре коротких части всегда в одном порядке. Выберите по одной из каждой колонки и послушайте.</span></p></div><div class="seg" id="seg" role="group" aria-label="Game">${Object.keys(D.builder).map(k => `<button data-g="${k}" aria-pressed="false">${D.builder[k].name}</button>`).join('')}</div></div><div class="cols" id="cols"></div><div class="out" aria-live="polite"><div><b id="callT"></b><p id="callR"></p></div><button class="st" id="callP"><i><b></b><b></b><b></b></i>Hear this call</button></div>`;
  const seg = host.querySelector('#seg'), cols = host.querySelector('#cols'); let g = start, sel = [];
  const update = () => {
    const c = D.builder[g].cols.map((col, i) => col[1][sel[i]]);
    const t = host.querySelector('#callT'); t.textContent = c.map((x, n) => n ? x.replace(/^[A-Z][a-z]/, m => m.toLowerCase()) : x).join(', '); t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
    host.querySelector('#callR').textContent = c.map(x => MEANING[x] || x).join(', ');
    host.querySelector('#callP').onclick = e => play(c, e.currentTarget);
    cols.querySelectorAll('.opt').forEach(o => o.setAttribute('aria-pressed', sel[+o.dataset.c] === +o.dataset.i));
  };
  const load = k => { g = k; sel = [0, 0, 0, 0];
    seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === k));
    cols.innerHTML = D.builder[k].cols.map((c, ci) => `<div><h3>${c[0]}</h3><small>${COL_RU[c[0]]}</small><div class="opts">${c[1].map((o, oi) => `<button class="st opt" data-c="${ci}" data-i="${oi}"><span>${esc(o)}<small>${esc(MEANING[o] || '')}</small></span></button>`).join('')}</div></div>`).join('');
    update(); };
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) load(b.dataset.g); });
  cols.addEventListener('click', e => { const b = e.target.closest('.opt'); if (!b) return; sel[+b.dataset.c] = +b.dataset.i; update(); });
  load(start);
}

/* game pages */
const arrow = '<svg viewBox="0 0 44 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M2 11c10-4 22-4 38-1M31 3l9 7-9 8"/></svg>';
const ruTitle = t => D.heads[t] || '';
const rows = items => `<div class="rows">${items.map(i => `<div class="row" data-r>${sticker(i[0])}<div><span class="tr">${esc(i[1])}</span>${D.how[i[0]] ? `<span class="how">${esc(D.how[i[0]])}</span>` : ''}</div></div>`).join('')}</div>`;
function game(k) {
  const g = D.games[k]; document.title = `${g.name} callouts | Comms Diff`;
  const secs = [], add = (id, title, html) => secs.push({id, title, html});
  add('phrases', g.groups[0].t, rows(g.groups[0].items));
  g.groups.slice(1).forEach((x, i) => add('p' + i, x.t, rows(x.items)));
  if (g.compass) add('compass', 'Compass drill', `<div class="panel cmp" id="cmp" data-r></div>`);
  if (g.maps) add('maps', 'Maps', `<div class="maps">${g.maps.map((m, i) => `<button class="mp" data-r data-map="${i}" aria-label="Open ${m} map"><img loading="lazy" src="maps/${m}.${g.mapExt}" alt="${m} map with English position names"><b>${m === 'dust2' ? 'Dust 2' : m}</b></button>`).join('')}</div><p class="src">Map images: <a href="${g.mapUrl}" rel="noopener">${g.mapSource}</a>. Learn five places first: both sites, mid and two main entrances.<br>Для начала выучите пять мест: оба плента, мид и два главных входа.</p>`);
  if (g.radar) add('radar', 'Radar with English names?', `<div class="panel note" data-r><p>Don't swap the game files.</p><p>In CS:GO you could replace the radar images. CS2 has no official support for that, and VAC checks game files on Valve servers. I found no safe guide, so it isn't worth risking your account.<span class="ru">Не подменяйте файлы игры. В CS:GO картинки радара можно было заменить, а в CS2 официальной поддержки нет, и VAC проверяет файлы. Безопасной инструкции я не нашёл, так что рисковать аккаунтом не стоит.</span></p><p><strong>What works without risk</strong><span class="ru">Что работает без риска</span></p><ul><li>Switch the game to English: Steam, CS2, Properties, General, Language.<span>Поставьте английский: Steam, CS2, Свойства, Общие, Язык.</span></li><li>Keep a map from this page on your phone or second screen.<span>Держите карту с этой страницы на телефоне или втором экране.</span></li><li>Walk the map offline with bots and say the places out loud.<span>Походите по карте с ботами и называйте места вслух.</span></li><li>Search the Steam Workshop for "callouts" practice maps.<span>Поищите в Мастерской Steam тренировочные карты по слову callouts.</span></li><li>Turn off radar rotation in the settings.<span>Отключите вращение радара в настройках.</span></li></ul></div>`);
  if (g.fixes) add('fix', 'Say it right', `<div class="rows">${g.fixes.map(f => `<div class="row fix" data-r><s>${esc(f[0])}<small>так не говорят</small></s>${arrow}${sticker(f[1])}<div><span class="tr">${esc(f[2])}</span>${D.how[f[1]] ? `<span class="how">${esc(D.how[f[1]])}</span>` : ''}</div></div>`).join('')}</div>`);
  if (g.sayit) add('say', 'How it sounds', `<div class="says">${g.sayit.map(w => `<div data-r>${sticker(w[0])}<span>${esc(w[1])}</span></div>`).join('')}</div>`);
  add('quiz', 'Quick quiz', `<div class="panel qz" id="qz" data-r></div>`);
  const jumps = [['phrases', 'Phrases', 'Фразы']].concat(g.compass ? [['compass', 'Compass drill', 'Компас']] : [], g.maps ? [['maps', 'Maps', 'Карты']] : [], g.fixes ? [['fix', 'Say it right', 'Ошибки']] : [], [['say', 'How it sounds', 'Произношение'], ['quiz', 'Quiz', 'Квиз']]);
  app.innerHTML = `<section class="ghead"><div class="cluster">${g.groups.concat(g.groups).slice(0, 3).map((x, i) => sticker(x.items[i === 2 ? 1 : 0][0], `style="--bob:${8 + i * 1.4}s;animation-delay:-${i}s"`)).join('')}</div><h1 class="${g.name.length > 9 ? 'long' : g.name.length > 4 ? 'mid' : ''}" aria-label="${g.name}">${letters(g.name)}</h1><p class="lead" data-r>${g.tagline}</p><p class="leadru" data-r>${D.tagRu[k]}</p><div class="jump" data-r>${jumps.map(j => `<button data-to="${j[0]}">${j[1]} <span>${j[2]}</span></button>`).join('')}</div></section>` +
    secs.map(s => `<section class="sec" id="s-${s.id}"><div class="sech" data-r><h2>${s.title}</h2><span>${ruTitle(s.title)}</span></div><div>${s.html}</div></section>`).join('');
  app.querySelector('.jump').addEventListener('click', e => { const b = e.target.closest('button'); if (b) scrollTo2(document.getElementById('s-' + b.dataset.to)); });
  app.querySelectorAll('.mp').forEach(b => b.onclick = () => openMap(g, +b.dataset.map));
  quiz(k, g, document.getElementById('qz'));
  if (g.compass) compass(document.getElementById('cmp'));
}

/* map viewer */
const box = document.getElementById('box'), boxImg = document.getElementById('boxImg'); let mg, mi;
let mapY = 0;
function openMap(g, i) { mg = g; mapY = scrollY; showMap(i); box.showModal(); if (lenis) lenis.stop(); }
box.addEventListener('close', () => { if (lenis) { lenis.start(); lenis.scrollTo(mapY, {immediate: true, force: true}); } scrollTo({top: mapY, behavior: 'instant'}); });
function showMap(i) { mi = (i + mg.maps.length) % mg.maps.length; boxImg.src = `maps/${mg.maps[mi]}.${mg.mapExt}`; boxImg.alt = `${mg.maps[mi]} map with English position names`; boxImg.style.animation = 'none'; void boxImg.offsetWidth; boxImg.style.animation = ''; }
document.getElementById('boxClose').onclick = () => box.close();
document.getElementById('boxPrev').onclick = () => showMap(mi - 1);
document.getElementById('boxNext').onclick = () => showMap(mi + 1);
box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') showMap(mi - 1); if (e.key === 'ArrowRight') showMap(mi + 1); });

/* quiz */
function quiz(k, g, host) {
  let i = 0, score = 0;
  const q = () => {
    if (i === g.quiz.length) { const all = score === g.quiz.length; host.innerHTML = `<p class="score">${score} of ${g.quiz.length}</p><p class="why">${all ? 'Clean round. Now say one of these out loud in your next match.' : 'Read the phrases above again and try one more round.'}</p><p class="whyr">${all ? 'Чистый раунд. Теперь скажите одну из этих фраз в следующей катке.' : 'Перечитайте фразы выше и попробуйте ещё раз.'}</p><button class="plain" id="again">Play again / Ещё раз</button>`; host.querySelector('#again').onclick = () => { i = 0; score = 0; q(); }; return; }
    const c = g.quiz[i], r = D.quizRu[k][i];
    host.innerHTML = `<p class="qn">Question ${i + 1} of ${g.quiz.length} / Вопрос ${i + 1} из ${g.quiz.length}</p><p class="qq">${esc(c.q)}</p><p class="qr">${esc(r.q)}</p><div class="qo">${c.o.map((o, n) => `<div class="qw"><button class="st" data-n="${n}">${esc(o)}</button><span class="qt">${esc(r.o[n])}</span></div>`).join('')}</div><div id="after"></div>`;
    host.querySelector('.qo').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return;
      const n = +b.dataset.n, ok = n === c.a; if (ok) score++;
      host.querySelectorAll('.qo button').forEach((x, m) => { x.disabled = true; x.classList.add(m === c.a ? 'right' : m === n ? 'wrong' : 'dim'); });
      host.querySelectorAll('.qt').forEach((t, m) => setTimeout(() => t.classList.add('on'), m * 100));
      host.querySelector('#after').innerHTML = `<p class="why">${ok ? 'Right. ' : 'Not this one. '}${esc(c.w)}</p><p class="whyr">${ok ? 'Верно. ' : 'Не то. '}${esc(r.w)}</p><button class="plain" id="next">${i + 1 === g.quiz.length ? 'See my score / Мой счёт' : 'Next question / Дальше'}</button>`;
      host.querySelector('#next').onclick = () => { i++; q(); };
    });
  };
  q();
}

/* Apex compass drill */
function compass(host) {
  const ticks = [...Array(36)].map((_, i) => { const a = i * 10 * Math.PI / 180, big = i % 9 === 0, r1 = big ? 150 : 166, r2 = 182; return `<line x1="${200 + r1 * Math.sin(a)}" y1="${200 - r1 * Math.cos(a)}" x2="${200 + r2 * Math.sin(a)}" y2="${200 - r2 * Math.cos(a)}" stroke="#EAECEF" stroke-opacity="${big ? .9 : .45}" stroke-width="${big ? 5 : 2.5}" stroke-linecap="round"/>`; }).join('');
  host.innerHTML = `<svg viewBox="0 0 400 400" id="dial" role="img" aria-label="Compass. Click the ring where the bearing should be.">
        <circle cx="200" cy="200" r="194" fill="#14171D" stroke="#6EB3A8" stroke-width="4"/>${ticks}
    <text class="tk" x="200" y="84">N 0</text><text class="tk" x="316" y="200">E 90</text><text class="tk" x="200" y="316">S 180</text><text class="tk" x="84" y="200">W 270</text>
    <g class="needle" id="ans" style="opacity:0"><line x1="200" y1="200" x2="200" y2="30" stroke="#7AB89E" stroke-width="5" stroke-dasharray="3 11" stroke-linecap="round"/></g>
    <g class="needle" id="ndl" style="opacity:0"><line x1="200" y1="200" x2="200" y2="30" stroke="#D8B46A" stroke-width="6" stroke-linecap="round"/><circle cx="200" cy="30" r="11" fill="#D8B46A"/></g>
    <circle cx="200" cy="200" r="9" fill="#EAECEF"/></svg>
    <div><p class="target" id="tgt"></p><p class="res" id="res" aria-live="polite"></p><button class="plain" id="nx">New enemy / Новый враг</button></div>`;
  const dial = host.querySelector('#dial'), ndl = host.querySelector('#ndl'), ans = host.querySelector('#ans'), tgt = host.querySelector('#tgt'), res = host.querySelector('#res'); let bearing, done;
  const fresh = () => { bearing = Math.floor(Math.random() * 24) * 15; done = false; tgt.textContent = `Enemy, ${bearing}`; res.innerHTML = 'Click the ring where this enemy is. North is 0, and numbers grow clockwise.<span>Нажмите на кольцо там, где стоит враг. Север равен 0, числа растут по часовой стрелке.</span>'; ndl.style.opacity = 0; ans.style.opacity = 0; };
  dial.addEventListener('click', e => { if (done) return; const r = dial.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const a = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, off = Math.round(Math.min(Math.abs(a - bearing), 360 - Math.abs(a - bearing)));
    done = true; ndl.style.opacity = 1; ndl.style.transform = `rotate(${a}deg)`; ans.style.opacity = 1; ans.style.transform = `rotate(${bearing}deg)`;
    const deg = off === 1 ? 'degree' : 'degrees';
    res.innerHTML = off === 0 ? 'Perfect call, right on target.<span>Идеально, точно в цель.</span>' : off <= 15 ? `Good call, only ${off} ${deg} off.<span>Отлично, ошибка всего ${off}°.</span>` : `${off} ${deg} off. The dotted line shows ${bearing}.<span>Ошибка ${off}°. Пунктир показывает ${bearing}.</span>`; });
  host.querySelector('#nx').onclick = fresh; fresh();
}

/* patch notes: what the project is, research context, and how it was made */
function about() {
  document.title = 'Patch notes | Comms Diff';
  const st = siteStats();
  const block = (en, ru, body) => `<section class="sec"><div class="sech" data-r><h2>${en}</h2><span>${ru}</span></div><div class="pnote" data-r>${body}</div></section>`;
  const para = (en, ru) => `<p>${en}<span class="ru">${ru}</span></p>`;
  const item = (en, ru) => `<li>${en}<span class="ru">${ru}</span></li>`;
  app.innerHTML = `<section class="ghead"><h1 class="mid" aria-label="Patch notes">${letters('Patch notes')}</h1><p class="lead" data-r>What this project is, why it helps and how it was made.</p><p class="leadru" data-r>Что это за проект, почему он работает и как сделан.</p></section>` +
  block('Mission', 'Цель', para('Help Russian-speaking players talk to their team in English, quickly and confidently.', 'Помочь русскоязычным игрокам говорить с командой на английском быстро и уверенно.') +
    para('School English is too slow for ranked. "There is one enemy on the balcony and he has very little health" is correct, but the round is over before you finish. "Last palace, low" says the same thing in one second.', 'Школьный английский слишком медленный для ранкеда. Длинная фраза правильная, но раунд закончится раньше, чем вы её договорите. «Last palace, low» говорит то же самое за секунду.')) +
  block('Research', 'Исследования и опросы', para('Surveys and esports studies show why a compact callout trainer actually helps:', 'Опросы и исследования в киберспорте подтверждают, что короткий тренажёр коллов реально решает проблему:') +
    `<div class="rgrid">
      <div class="rcard"><b>~70%</b><span>of online gamers use voice chat in matches</span><small>Voicebot &amp; Speechly survey (1,000+ gamers); 72% of voice users also face toxicity, which pushes non-native speakers to stay silent.</small></div>
      <div class="rcard"><b>#3</b><span>Russian is the 3rd largest language on Steam (~8–10%)</span><small>Valve Steam Hardware &amp; Software Survey — millions of Russian-speaking players join international lobbies daily.</small></div>
      <div class="rcard"><b>5%</b><span>speak English fluently despite 93% naming it #1</span><small>VCIOM national survey (Russia) &amp; EF EPI 2025 (#49, moderate proficiency) — huge gap between need and confidence.</small></div>
      <div class="rcard"><b>Short calls</b><span>Expert CS teams win with fast, factual callouts</span><small>Eldadi et al. (2025), Journal of Sport &amp; Exercise Psychology — winning teams share short action calls, not complex grammar.</small></div>
    </div>`) +
  block('Who it\'s for', 'Для кого', para('Russian-speaking players who know almost no English or are just starting to learn it, and who end up in international lobbies.', 'Русскоязычные игроки, которые почти не знают английского или только начинают его учить и попадают в международные лобби.')) +
  block('How the phrases were chosen', 'Как выбирались фразы', para('They were collected from the way players really talk in the community, with the help of AI, and then checked against my own experience of playing these games. That is why there is no Dota or LoL here: I have not played them.', 'Фразы собраны из того, как реально говорят игроки в сообществе, с помощью ИИ, и проверены моим личным игровым опытом. Поэтому здесь нет Dota и LoL: в них я не играл.')) +
  block('The rule', 'Правило', para('Every game has its own language, so don\'t mix them. Nobody says "cracked" in CS2.', 'У каждой игры свой язык, поэтому не смешивайте их. В CS2 никто не говорит «cracked».')) +
  block('What\'s inside', 'Что внутри', `<ul class="plist">${item(`${st.games} games`, 'игр')}${item(`${st.maps} maps`, 'карт')}${item(`${st.phrasesLabel} voiced phrases`, 'фраз с озвучкой')}${item(`${st.quizzes} quiz questions`, 'вопросов в квизах')}${item('A call builder', 'конструктор коллов')}${item('A compass drill for Apex', 'тренажёр компаса для Apex')}</ul>`) +
  block('Credits', 'Титры', `<ul class="plist one">${item('Made by Danil Navoytsev', 'Автор: Данил Навойцев')}${item('Voices are generated by a neural speech model', 'Голоса созданы нейросетью')}${item('Maps: <a href="https://totalcsgo.com/callouts" rel="noopener">totalcsgo.com</a> and the <a href="https://blog.exitlag.com/valorant-callouts" rel="noopener">ExitLag Blog</a>', 'Карты: totalcsgo.com и ExitLag Blog')}${item('Game names belong to their owners', 'Названия игр принадлежат их владельцам')}</ul>`) +
  block('Version history', 'История версий', `<dl class="vers"><div><dt>v2.2</dt><dd>Added interactive scroll-driven 3D headset animation alongside the realistic tactical briefing map.<span class="ru">Добавлена интерактивная скролл-анимация киберспортивной гарнитуры в дополнение к реалистичной тактической карте.</span></dd></div><div><dt>v2.1</dt><dd>Calmer matte graphite palette, realistic tactical briefing map, removed distracting cursor/particle effects, and added research data.<span class="ru">Спокойная матовая графитовая палитра, реалистичная тактическая брифинг-карта, убраны лишние эффекты курсора и частиц, добавлен блок исследований.</span></dd></div><div><dt>v2.0</dt><dd>Main menu, folding briefing map, settings and patch notes.<span class="ru">Главное меню, раскладывающаяся брифинг-карта, настройки и patch notes.</span></dd></div><div><dt>v1.0</dt><dd>First version: phrases, maps, voice and quizzes.<span class="ru">Первая версия: фразы, карты, озвучка и квизы.</span></dd></div></dl>`);
}

/* basics */
function basics() {
  document.title = 'Basics | Comms Diff';
  const st = [['How many','Сколько','Say the number first, so your team knows the danger.','Сначала число, чтобы команда понимала опасность.','"Two" (двое)'],['Where','Где','Use the name of the place, or a bearing in Apex.','Название места, а в Apex градусы.','"B apps" (квартиры B)'],["What's happening",'Что происходит','Only what changes the decision.','Только то, что влияет на решение.','"One AWP" (один со снайперкой)'],['What we do','Что делаем','Finish with the plan, if there is one.','В конце план, если он есть.','"Fall back" (отходим)']];
  app.innerHTML = `<section class="ghead"><h1 class="mid" aria-label="Basics">${letters('Basics')}</h1><p class="lead" data-r>A good call takes one or two seconds. Articles and "he is going to" only slow you down.</p><p class="leadru" data-r>Основы. Хороший колл длится одну-две секунды. Артикли и длинные конструкции только мешают.</p></section>
   <section class="sec"><div class="sech" data-r><h2>The formula</h2><span>Формула</span></div><div><ol class="steps">${st.map(s => `<li data-r><b>${s[0]}</b><small>${s[1]}</small><span>${s[2]}</span><span class="ru">${s[3]}</span><em>${s[4]}</em></li>`).join('')}</ol><p class="rule" data-r>Every game has its own slang, so don't carry it across. Saying something with a mistake still beats saying nothing.</p><p class="ruler" data-r>У каждой игры свой сленг, не переносите его между играми. Сказать с ошибкой всё равно лучше, чем промолчать.</p></div></section>
   <section class="sec"><div class="sech" data-r><h2>Chat words</h2><span>Слова из чата</span></div>${rows(D.chat)}</section>
   <section class="sec"><div class="sech" data-r><h2>When you are lost</h2><span>Если вы растерялись</span></div>${rows(D.survival)}</section>`;
}
document.querySelector('.skip').onclick = e => { e.preventDefault(); app.focus(); };
applyFx(); draw(); requestAnimationFrame(frame);
