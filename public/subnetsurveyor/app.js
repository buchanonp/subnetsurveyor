{
const E = window.Engine, STOPS = window.STOPS, $ = s => document.querySelector(s), app = $('#app');
const { ip, f, mask, wild, net, size, bcast, usable } = E;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- progress: kept in this browser only ---------- */
const KEY = 'subnet-surveyor';
const blank = () => ({ v: 1, epoch: 0, xp: 0, stops: {}, carve: 0, sprint: 0, exam: {}, day: '', streak: 0, mute: false, at: 0, won: '', name: '' });
const good = o => o && typeof o === 'object' && typeof o.xp === 'number';
function merge(a, b) {
  if ((a.epoch || 0) !== (b.epoch || 0)) return (a.epoch || 0) > (b.epoch || 0) ? a : b;
  const m = Object.assign(blank(), a), hi = (x, y) => Math.max(+x || 0, +y || 0);
  m.xp = hi(a.xp, b.xp); m.carve = hi(a.carve, b.carve); m.sprint = hi(a.sprint, b.sprint);
  m.stops = {}; for (const k of new Set([...Object.keys(a.stops || {}), ...Object.keys(b.stops || {})])) {
    const x = (a.stops || {})[k] || {}, y = (b.stops || {})[k] || {}, w = hi(x.seen, 0) >= hi(y.seen, 0) ? x : y;
    m.stops[k] = { best: hi(x.best, y.best), seen: hi(w.seen, 0), right: hi(w.right, 0) }; }
  m.exam = {}; for (const k of ['ccna', 'sec']) { const v = hi((a.exam || {})[k], (b.exam || {})[k]); if (v) m.exam[k] = v; }
  m.won = String(a.won || b.won || ''); m.name = String(a.name || b.name || '').slice(0, 40);
  const newer = String(a.day || '') >= String(b.day || '') ? a : b; m.day = String(newer.day || ''); m.streak = newer.day === (a === newer ? b : a).day ? hi(a.streak, b.streak) : hi(newer.streak, 0);
  return m;
}
let P = blank();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (good(s)) P = merge(P, s), P.epoch = s.epoch || 0, P.mute = !!s.mute, P.at = s.at | 0; } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} rank(); }
const RANKS = [[0, 'Trainee'], [150, 'Apprentice'], [400, 'Assistant Surveyor'], [800, 'Surveyor'], [1400, 'Senior Surveyor'], [2200, 'Master Surveyor'], [3200, 'Island Legend']];
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1];
function rank() { $("#rank").innerHTML = `<span class="r">${rankOf(P.xp)}, </span>${E.num(P.xp)} XP`; }
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function gain(n) {
  const old = rankOf(P.xp), t = today(); P.xp += n;
  if (P.day !== t) { const y = new Date(); y.setDate(y.getDate() - 1); P.streak = P.day === today(y) ? P.streak + 1 : 1; P.day = t; }
  if (rankOf(P.xp) !== old) { toast('New rank: ' + rankOf(P.xp)); beep('win'); }
}
function tally(stop, ok) { const s = P.stops[stop] = P.stops[stop] || { best: 0, seen: 0, right: 0 }; s.seen++; if (ok) s.right++; }
const starsFor = pct => pct >= 100 ? 3 : pct >= 85 ? 2 : pct >= 70 ? 1 : 0;
const stars = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span>`;
const bestStars = n => starsFor((P.stops[n] || {}).best || 0);
const acc = n => { const s = P.stops[n]; return s && s.seen ? s.right / s.seen : null; };

let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
const beep = k => { if (!P.mute) Sound.play(k); };
const sndBtn = $('#snd'), drawSnd = () => { sndBtn.setAttribute('aria-pressed', !P.mute); sndBtn.title = P.mute ? 'Turn sound on' : 'Turn sound off'; sndBtn.classList.toggle('off', P.mute); };
sndBtn.onclick = () => { P.mute = !P.mute; if (P.mute) Sound.stop(); else beep('happy'); save(); drawSnd(); }; drawSnd();

/* ---------- Plumb the duck ---------- */
function duck(mood) {
  const eye = mood === 'ok' ? '<path d="M71 46q5-6 10 0" fill="none" stroke="#10302f" stroke-width="3.5" stroke-linecap="round"/>' : mood === 'no' ? '<circle cx="76" cy="46" r="4" fill="#10302f"/><path d="M68 37l12 3" stroke="#10302f" stroke-width="3" stroke-linecap="round"/>' : '<circle cx="76" cy="45" r="4.5" fill="#10302f"/><circle cx="77.500" cy="43.500" r="1.500" fill="#fff"/>';
  const wing = mood === 'ok' ? 'M44 92q-22-14-26-38 20 4 38 22z' : 'M40 82q22-4 34 10-10 20-32 14-10-10-2-24z';
  const open = mood === 'ok' || mood === 'no';
  return `<g class="d-body"><path d="M52 126v12h-10M70 126v12h12" fill="none" stroke="#e8852a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M46 62q-4 14-14 18-14-2-22-12 0 60 48 62 36 0 38-32 0-20-12-34z" fill="#fff"/><path d="M12 82q6 46 46 48 30 0 36-24-20 14-44 6-26-8-38-30z" fill="#cfe3dc"/>
  <path d="M34 80q14 14 58 6 6 18-6 32-26 14-54 0-6-20 2-38z" fill="#f39a2d"/><path d="M46 86l-2 36M74 88l2 34M32 104q30 10 60 0" fill="none" stroke="#fff2a8" stroke-width="5"/>
  <path class="d-wing" d="${wing}" fill="#fff" stroke="#b9d2ca" stroke-width="2"/>
  <g class="d-head">${open ? '<path class="d-jaw" d="M86 53q16 0 24 6-10 8-24 2z" fill="#c96a17"/>' : ''}<circle cx="68" cy="46" r="24" fill="#fff"/><path d="M46 56a24 24 0 0 0 42 4q-20 6-42-4z" fill="#cfe3dc"/>${mood === 'no' ? '<circle cx="66" cy="55" r="8" fill="#e5392f" opacity=".45"/>' : ''}
  <path d="${open ? 'M86 45q20-3 28 6-14 5-28 4z' : 'M87 48q20-2 26 6-12 8-28 4z'}" fill="#e8852a"/>${eye}
  <path d="M43 36q2-26 27-26 22 0 24 22z" fill="#f7c93f"/><path d="M43 36q2-26 27-26-14 6-15 25z" fill="#dda923"/><path d="M38 37q30-9 66-4 2 5-3 6-32-4-61 2z" fill="#f7c93f"/><path d="M66 10q8 6 9 22" fill="none" stroke="#fff2a8" stroke-width="4"/></g></g>`;
}
const duckSvg = (mood, box = '0 0 124 144') => `<svg class="${mood || ''}" viewBox="${box}" aria-hidden="true">${duck(mood)}</svg>`;
const BURST = { ok: '<g class="burst"><path d="M142 12h72q8 0 8 8v24q0 8-8 8h-54l-20 16 5-16h-3q-8 0-8-8V20q0-8 8-8z" fill="#fff" stroke="#10302f" stroke-width="2.500"/><text x="178" y="39" fill="#10302f">Quack!</text></g>', no: '<g class="burst"><g transform="translate(-9 0)"><path d="M132 20l12 4 6-14 14 10 14-14 10 13 16-9 3 14 18 0-9 13 10 12-17 2-3 13-15-8-11 12-10-12-14 10-3-12-24 14 9-20-10-9 12-6z" fill="#e5392f" stroke="#10302f" stroke-width="2.500"/><text x="178" y="43" fill="#fff">QUACK!</text></g></g>' };
const scene = mood => `<svg class="${mood || ''}" viewBox="0 0 230 210" aria-hidden="true"><circle cx="186" cy="40" r="20" fill="#f7c93f"/><path d="M0 130q60-46 120-14t110-10v104H0z" fill="var(--grass)"/><path d="M0 166q80-26 230 0v44H0z" fill="var(--grass2)"/>
  <path d="M176 104l-14 82M178 104l16 82M177 104v70" stroke="#7a4a1f" stroke-width="5" stroke-linecap="round"/><rect x="160" y="86" width="34" height="18" rx="3" fill="#e5392f"/><rect x="150" y="90" width="12" height="10" fill="#10302f"/><rect x="172" y="78" width="10" height="9" fill="#f7c93f"/><g transform="translate(18 50) scale(1.02)">${duck(mood)}</g>${BURST[mood] || ''}</svg>`;

/* ---------- map ---------- */
const road = n => { const p = STOPS.map(s => s.at); let d = `M${p[0]}`; for (let i = 1; i < n; i++) { const [a, b] = p[i - 1], [x, y] = p[i]; d += ` Q${(a + x) / 2 + (i % 2 ? -1 : 1) * (y - b) * .18} ${(b + y) / 2 + (i % 2 ? 1 : -1) * 22} ${x} ${y}`; } return d; };
const roadLen = n => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', road(n)); return n < 2 ? 0 : e.getTotalLength(); };
const duckHome = () => STOPS.every(s => bestStars(s.n)) ? 14 : nextStop();
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let trip = null, walk = 0, walkT = 0;             // trip: {from, to, open} asked for by the end of a drill
function travel(from, to, done) {      // the duck waddles along the road while the tune plays
  P.at = to; save(); beep('journey'); const g = $('#walker'), wm = $('.wrapmap'), end = STOPS[to - 1].at;
  if (calm.matches) { g.setAttribute('transform', `translate(${end[0] - 92} ${end[1] - 92})`); if (done) walkT = setTimeout(done, 900); return; }
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', road(14)); const a = roadLen(from), b = roadLen(to), ms = Sound.journeyMs - 350, t0 = performance.now(); g.classList.add('walking'); let px = STOPS[from - 1].at[0];
  const frame = now => { const t = Math.min(1, Math.max(0, now - t0) / ms), e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2, p = path.getPointAtLength(a + (b - a) * e), left = p.x < px - .05 && t < 1; px = p.x;
    const off = -92 + 54 * Math.min(1, Math.sin(Math.PI * t) * 1.6), step = Math.sin(t * ms / 95);
    g.setAttribute('transform', `translate(${p.x + off} ${p.y - 92 - Math.abs(step) * 5})${left ? ' translate(77 0) scale(-1 1)' : ''} rotate(${t < 1 ? step * 6 : 0} 38 86)`);
    wm.scrollLeft = p.x / 1000 * wm.scrollWidth - wm.clientWidth / 2;
    if (t < 1) walk = requestAnimationFrame(frame); else { g.classList.remove('walking'); if (done) walkT = setTimeout(done, 450); } };
  walk = requestAnimationFrame(frame);
}
function mapSvg() {
  const d = road(14), here = P.at || duckHome();
  const tree = ([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="6" cy="2" rx="20" ry="6" fill="#0003"/><path d="M-3 0h6v-14h-6z" fill="#7a4a1f"/><path d="M0-52q20 14 19 28-6 14-19 14t-19-14q-1-14 19-28z" fill="var(--grass2)"/><path d="M0-52q20 14 19 28-6 14-19 14 14-18 0-42z" fill="#0002"/></g>`;
  const house = ([x, y, c]) => `<g transform="translate(${x} ${y})"><path d="M-18 0v-20h36V0z" fill="#fff"/><path d="M4 0v-20h14V0z" fill="#d9e4da"/><path d="M-24-18L-6-38h24l8 20z" fill="${c}"/><path d="M-10 0v-12h9V0z" fill="#10302f"/></g>`;
  const trees = [[250, 300, 1], [280, 285, .8], [165, 300, .8], [545, 335, .9], [575, 480, 1], [545, 470, .8], [610, 465, .9], [425, 380, .7], [445, 330, .8], [780, 150, .8], [905, 270, .8], [690, 480, .9], [170, 420, .9], [195, 435, .7], [390, 130, .7]].map(tree).join('');
  const houses = [[500, 265, '#e5392f'], [545, 278, '#14808a'], [715, 300, '#e5392f'], [755, 318, '#c9781f'], [330, 268, '#14808a'], [820, 465, '#e5392f']].map(house).join('');
  const nodes = STOPS.map(s => { const [x, y] = s.at, st = bestStars(s.n), done = st > 0;
    return `<a href="#stop-${s.n}" aria-label="Stop ${s.n}, ${s.name}: ${s.topic}${done ? `, ${st} stars` : ''}">${done ? `<path d="M${x + 13} ${y - 14}v-44" stroke="#10302f" stroke-width="4"/><path d="M${x + 14} ${y - 58}l30 10-30 11z" fill="#e5392f"/>` : ''}<ellipse cx="${x + 3}" cy="${y + 7}" rx="26" ry="22" fill="#0004"/><circle class="disc" cx="${x}" cy="${y}" r="24" fill="${done ? '#f7c93f' : '#fff'}" stroke="#10302f" stroke-width="4"/><text x="${x}" y="${y + 8}" fill="#10302f">${s.n}</text></a>`; }).join('');
  const [dx, dy] = STOPS[here - 1].at;
  return `<svg class="map" viewBox="0 0 1000 560" role="group" aria-label="Island map with 14 stops">
  <g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"><path d="M20 90q14-10 28 0t28 0M900 80q14-10 28 0t28 0M30 500q14-10 28 0t28 0M900 500q14-10 28 0t28 0M150 60q14-10 28 0M700 545q14-10 28 0t28 0"/></g>
  <path d="M60 340q-10-90 80-150 60-90 200-100 90 0 140-20 120-40 240 20 130 40 200 130 60 100 0 210-60 90-180 80-110-10-180 20-110 40-220 0-90 10-170-40-100-50-110-150z" fill="#fff" fill-opacity=".28"/>
  <path d="M76 340q-10-84 76-138 60-84 192-94 90 0 140-20 116-36 228 20 124 40 190 124 54 94 0 194-56 82-168 72-110-10-180 20-106 38-212 0-90 10-162-38-94-50-104-140z" fill="var(--sand)"/>
  <path d="M94 336q-6-76 74-124 56-80 180-88 90 0 140-20 108-32 216 20 118 38 180 118 48 88 0 176-52 74-156 64-110-10-180 20-100 34-200 0-90 10-154-36-90-48-100-130z" fill="var(--grass)"/>
  <path d="M470 150l70-84q30-26 60 0l80 90q-100 50-210-6z" fill="var(--grass2)"/><path d="M570 58q16-6 30 8l80 90q-40 20-76 22 10-70-34-120z" fill="#0002"/>
  <path d="M770 250q60-70 130-40 50 60 40 100-90 10-170-60z" fill="var(--grass2)"/><path d="M310 330q50-60 110 0-50 40-110 0z" fill="var(--grass2)"/>
  <g transform="translate(700 440)"><path d="M-60-20h110v64h-110z" fill="var(--sun)" transform="skewX(-16)"/><path d="M-60 12h110M-5-20v64M22-20v32" stroke="#10302f" stroke-width="3" transform="skewX(-16)"/><path d="M-60-20h55v32h-55z" fill="#e8852a" transform="skewX(-16)"/></g>
  <path d="${d}" fill="none" stroke="#0003" stroke-width="22" transform="translate(3 5)"/><path d="${d}" fill="none" stroke="var(--road)" stroke-width="18" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#c9a85a" stroke-width="3" stroke-dasharray="10 12"/>
  ${trees}${houses}
  <path d="M888 474q8-22 40-22t44 24q-40 16-84-2z" fill="#6f7f7a"/><g transform="translate(930 462)"><path d="M-14 0L-8-70H8L14 0z" fill="#fff"/><path d="M-12-22l1.500-16h21L12-22zM-9.500-54l1.500-16H8l1.500 16z" fill="#e5392f"/><path d="M-10-70h20v-14h-20z" fill="#f7c93f"/><path d="M-13-84L0-98l13 14z" fill="#10302f"/></g>
  <g transform="translate(330 524)"><path d="M-30 0h64l-12 18h-42z" fill="#e5392f"/><path d="M0 0v-42" stroke="#10302f" stroke-width="4"/><path d="M4-40l28 32H4z" fill="#fff"/><path d="M-4-34l-20 26h20z" fill="#e8f3ee"/></g>
  ${nodes}<g id="walker" transform="translate(${dx - 92} ${dy - 92})" style="pointer-events:none"><g transform="scale(.62)"><g class="bob">${duck()}</g></g></g></svg>`;
}
const allDone = () => STOPS.every(s => bestStars(s.n)); let lastDrill = '';
const nextStop = () => (STOPS.find(s => !bestStars(s.n)) || STOPS[0]).n;
function viewMap() {
  const go2 = trip; trip = null; if (go2) P.at = go2.from; else if (!P.at || !P.xp) P.at = duckHome();
  const n = nextStop(), s = STOPS[n - 1], done = STOPS.filter(x => bestStars(x.n)).length, fresh = !P.xp;
  const seen = STOPS.filter(x => acc(x.n) != null);
  app.innerHTML = `<div class="sea"><div class="maphead"><div><h1>${done === 14 ? 'The whole island is surveyed' : fresh ? 'Learn to divide a network, one plot at a time' : 'Welcome back, surveyor'}</h1>
    <p>${fresh ? 'Fourteen stops take you from binary to firewall rules. Each has a short lesson and a drill.' : `${done} of 14 stops flagged${P.streak > 1 ? `, ${P.streak} days in a row` : ''}. Sprint best ${P.sprint}.`}</p></div>
    <a class="btn go" href="${done === 14 ? '#finale' : '#stop-' + n}">${done === 14 ? 'See your certificate' : (fresh ? 'Start at ' : 'Go to ') + s.name}</a></div>
    <div class="wrapmap" tabindex="0" aria-label="Map, scrolls sideways on small screens">${mapSvg()}</div></div>
  <div class="wrap"><div class="row" style="justify-content:space-between;margin-bottom:14px"><h2 style="margin:0">All stops</h2>${seen.length ? '<button id="weak">Practice my weakest topics</button>' : ''}</div>
    <ol class="stops">${STOPS.map(x => `<li><a href="#stop-${x.n}" class="${bestStars(x.n) ? 'done' : ''}"><span class="no">${x.n}</span><span><b>${x.name}</b><small>${x.topic}${acc(x.n) != null ? `. ${Math.round(acc(x.n) * 100)}% right so far` : ''}</small></span>${stars(bestStars(x.n))}</a></li>`).join('')}</ol>
    <p style="margin-top:18px;color:var(--soft)">Every stop is open, so skip ahead if you know the basics. A flag takes 70%, two stars 85%, three stars a perfect drill.</p></div>
  <div class="modes"><div class="wrap"><div><h2>Carve</h2><p>Cut a /24 into plots so every client gets a subnet that fits.</p><a class="btn" href="#carve">Open level ${P.carve + 1}</a></div><div><h2>Sprint</h2><p>Ninety seconds. Streaks multiply your score and misses cost time.</p><a class="btn" href="#sprint">Race the clock</a></div><div><h2>Exam</h2><p>Timed practice in a CCNA or Security+ blend, with a report by topic.</p><a class="btn" href="#exam">Sit a paper</a></div></div></div>
  `;
  const wm = $('.wrapmap'), at = STOPS[P.at - 1].at; wm.scrollLeft = at[0] / 1000 * wm.scrollWidth - wm.clientWidth / 2;
  if ($('#weak')) $('#weak').onclick = () => { const w = seen.sort((a, b) => acc(a.n) - acc(b.n)).slice(0, 3).map(x => x.n); startDrill(0, E.mix([...w, ...w, ...w, w[0]])); };
  if (go2) { const h = $('.maphead'), t = STOPS[go2.to - 1]; h.innerHTML = `<div><h1>On the road to ${t.name}</h1><p>${t.topic}</p></div><button id="skip">Skip the walk</button>`; const open = () => go('#stop-' + go2.to); $('#skip').onclick = open; requestAnimationFrame(() => $('#skip') && wm.scrollIntoView({ block: 'nearest' })); travel(go2.from, go2.to, open); }
  else if (P.at !== duckHome()) travel(P.at, duckHome());
}

/* ---------- lesson widgets ---------- */
const octets = (n, p, cls) => n.map((o, i) => `<div>${[...E.bin8(o)].map((b, j) => `<i class="${cls(i * 8 + j)}">${b}</i>`).join('')}</div>`).join('');
const bytes = a => f(a).split('.').map(Number);
const facts = o => `<dl class="facts">${Object.entries(o).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
function parseCidr(s) { const m = s.trim().replace(/\s+/g, ' ').match(/^(\d+\.\d+\.\d+\.\d+)(?:\s?\/\s?(\d{1,2})| (\d+\.\d+\.\d+\.\d+))?$/); if (!m || !E.isIp(m[1])) return null;
  let p = m[2] != null ? +m[2] : 24; if (m[3]) { p = [...Array(33).keys()].find(x => f(mask(x)) === m[3]); if (p == null) return null; } return p > 32 ? null : [ip(m[1]), p]; }
const W = {
  bits(el) { let v = 172; const draw = foc => { el.innerHTML = `<div class="bits">${[128, 64, 32, 16, 8, 4, 2, 1].map(b => `<button aria-pressed="${!!(v & b)}" data-b="${b}"><small>${b}</small>${v & b ? 1 : 0}</button>`).join('')}</div><p class="big">${v}</p><p>${v ? [128, 64, 32, 16, 8, 4, 2, 1].filter(b => v & b).join(' + ') : 'Everything is off'}</p>`;
    el.querySelectorAll('button').forEach(b => b.onclick = () => { v ^= +b.dataset.b; draw(b.dataset.b); }); if (foc) el.querySelector(`[data-b="${foc}"]`).focus(); }; draw(); },
  prefix(el, id) { el.innerHTML = `<label for="${id}">Prefix <span class="mono"></span></label><input type="range" id="${id}" min="8" max="32" value="26"><div class="b32"></div><div class="out"></div>`;
    const r = el.querySelector('input'), draw = () => { const p = +r.value, m = mask(p); el.querySelector('span').textContent = '/' + p; el.querySelector('.b32').innerHTML = octets(bytes(m), p, i => i < p ? 'n' : '');
      el.querySelector('.out').innerHTML = facts({ 'Mask': f(m), 'Network bits (red)': p, 'Host bits (yellow)': 32 - p, 'Usable hosts': E.num(usable(p)), ...(p >= 24 ? { [`/${p} subnets in a /24`]: 2 ** (p - 24) } : p >= 16 ? { [`/${p} subnets in a /16`]: 2 ** (p - 16) } : {}) }); };
    r.oninput = draw; draw(); },
  cut(el, id) { el.innerHTML = `<label for="${id}p">Prefix <span class="mono a"></span></label><input type="range" id="${id}p" min="24" max="28" value="26"><label for="${id}h">Address <span class="mono b"></span></label><input type="range" id="${id}h" min="0" max="255" value="77"><div class="strip"></div><div class="out"></div>`;
    const [r, h] = el.querySelectorAll('input'), draw = () => { const p = +r.value, a = +h.value, s = size(p), n = a - a % s; el.querySelector('.a').textContent = `/${p}, block size ${s}`; el.querySelector('.b').textContent = '192.168.1.' + a;
      el.querySelector('.strip').innerHTML = Array.from({ length: 256 / s }, (_, i) => `<div class="${i * s === n ? 'on' : ''}">${s >= 32 || i % 2 === 0 ? '.' + i * s : ''}</div>`).join('') + `<span class="pin" style="left:${(a + .5) / 2.56}%"></span>`;
      const kind = a === n ? 'the network address' : a === n + s - 1 ? 'the broadcast' : 'a usable host';
      el.querySelector('.out').innerHTML = facts({ Network: '.' + n, 'First host': '.' + (n + 1), 'Last host': '.' + (n + s - 2), Broadcast: '.' + (n + s - 1), 'Next network': n + s > 255 ? '192.168.2.0' : '.' + (n + s) }) + `<p style="margin:12px 0 0">192.168.1.${a} is ${kind}.</p>`; };
    r.oninput = h.oninput = draw; draw(); },
  wild(el, id) { el.innerHTML = `<label for="${id}">Prefix <span class="mono"></span></label><input type="range" id="${id}" min="8" max="32" value="26"><div class="out"></div>`;
    const r = el.querySelector('input'), draw = () => { const p = +r.value; el.querySelector('span').textContent = '/' + p; el.querySelector('.out').innerHTML = facts({ Mask: f(mask(p)), Wildcard: f(wild(p)), 'Addresses matched': E.num(size(p)) }); }; r.oninput = draw; draw(); },
  sum(el, id) { el.innerHTML = `<label for="${id}a">First network <span class="mono a"></span></label><input type="range" id="${id}a" min="0" max="31" value="8"><label for="${id}c">How many in a row <span class="mono b"></span></label><input type="range" id="${id}c" min="2" max="8" value="4"><div class="rows mono"></div><div class="out"></div>`;
    const [r, c] = el.querySelectorAll('input'), draw = () => { const a = +r.value, n = +c.value, s = E.summary(ip(`10.1.${a}.0`), ip(`10.1.${a + n - 1}.0`)), extra = 2 ** (24 - s.p) - n; el.querySelector('.a').textContent = `10.1.${a}.0/24`; el.querySelector('.b').textContent = n;
      el.querySelector('.rows').innerHTML = Array.from({ length: n }, (_, i) => `<div class="b32" style="grid-template-columns:90px 180px"><span>10.1.${a + i}.0</span><div>${[...E.bin8(a + i)].map((b, j) => `<i class="${16 + j < s.p ? 'n' : ''}">${b}</i>`).join('')}</div></div>`).join('');
      el.querySelector('.out').innerHTML = `<p class="big mono">${f(s.n)}/${s.p}</p><p style="margin:0">The red bits match in every row: 16 + ${s.p - 16} = /${s.p}. ${extra ? `This also claims ${extra} other network${extra > 1 ? 's' : ''}.` : 'It covers these networks exactly.'}</p>`; }; r.oninput = c.oninput = draw; draw(); },
  lpm(el, id) { const T = [['10.20.0.0', 16, 'East road'], ['10.20.30.0', 24, 'North road'], ['10.20.30.64', 27, 'Harbor road'], ['0.0.0.0', 0, 'Bridge off the island']], ex = ['10.20.30.70', '10.20.30.9', '10.20.99.1', '8.8.8.8'];
    el.innerHTML = `<label for="${id}">Destination</label><div class="row" style="margin:6px 0"><input type="text" id="${id}" value="10.20.30.70" inputmode="decimal" autocomplete="off"></div><div class="row">${ex.map(e => `<button class="mono" data-e="${e}">${e}</button>`).join('')}</div><div class="routes" aria-live="polite"></div>`;
    const i = el.querySelector('input'), draw = () => { const v = i.value.trim(), ok = E.isIp(v), hits = ok ? T.filter(t => E.inNet(ip(v), ip(t[0]), t[1])) : [], win = hits.slice().sort((a, b) => b[1] - a[1])[0];
      el.querySelector('.routes').innerHTML = T.map(t => `<div class="${t === win ? 'hit win' : hits.includes(t) ? 'hit' : 'no'}"><span>${t[0]}/${t[1]}</span><span>${t[2]}</span><span>${!ok ? 'type an address' : t === win ? 'longest match, used' : hits.includes(t) ? 'matches, but shorter' : 'no match'}</span></div>`).join(''); };
    i.oninput = draw; el.querySelectorAll('button').forEach(b => b.onclick = () => { i.value = b.dataset.e; draw(); }); draw(); },
  calc(el, id) { el.innerHTML = `<label for="${id}">Address and prefix, or address and mask</label><div style="margin:6px 0"><input type="text" id="${id}" value="${el.dataset.v || '192.168.5.77/28'}" autocomplete="off" spellcheck="false"></div><div class="out" aria-live="polite"></div>`;
    const i = el.querySelector('input'), draw = () => { const r = parseCidr(i.value), o = el.querySelector('.out'); if (!r) { o.innerHTML = '<p>Type something like 172.16.77.200/20 or 10.0.0.9 255.255.255.0.</p>'; return; }
      const [a, p] = r, n = net(a, p); o.innerHTML = `<div class="b32">${octets(bytes(a), p, x => x < p ? 'n' : '')}</div>` + facts({ Network: f(n) + '/' + p, Mask: f(mask(p)), Wildcard: f(wild(p)), ...(p < 31 ? { 'First host': f(n + 1), 'Last host': f(bcast(n, p) - 1), Broadcast: f(bcast(n, p)) } : p === 31 ? { 'Both usable (point-to-point)': f(n) + ' and ' + f(n + 1) } : { 'Single host': f(n) }), 'Usable hosts': E.num(usable(p)), ...(p ? { 'Block size': `${E.block(p).step} in octet ${E.block(p).i + 1}` } : {}) }); };
    i.oninput = draw; draw(); },
  zones(el) { const Z = [['Users', '10.1.0.0/24', ['Laptop', 'Reception PC']], ['Screened subnet', '10.1.1.0/28', ['Web server', 'Mail relay']], ['Servers', '10.1.2.0/27', ['Database', 'Payroll']], ['Management', '10.1.3.0/29', ['Jump server']]];
    let flat = true, src = 'Web server'; const open = { 'Web server': ['Database'], 'Laptop': ['Web server', 'Mail relay'], 'Reception PC': ['Web server', 'Mail relay'], 'Mail relay': [], 'Database': [], 'Payroll': [], 'Jump server': ['Web server', 'Mail relay', 'Database', 'Payroll'] };
    const draw = () => { const mine = Z.find(z => z[2].includes(src)), reach = h => h === src ? 'src' : flat || mine[2].includes(h) || open[src].includes(h) ? 'hot' : ''; const all = Z.flatMap(z => z[2]), k = all.filter(h => reach(h) === 'hot').length;
      el.innerHTML = `<div class="row"><button aria-pressed="${flat}" data-f="1">One flat /16</button><button aria-pressed="${!flat}" data-f="0">Segmented, with rules</button></div><div class="zones ${flat ? 'flat' : ''}">${Z.map(z => `<div class="zone"><b>${flat ? '10.1.0.0/16' : z[0] + '<br><span class="mono" style="font-size:14px">' + z[1] + '</span>'}</b>${z[2].map(h => `<button class="${reach(h)}" data-h="${h}">${h}</button>`).join('')}</div>`).join('')}</div><p style="margin:0" aria-live="polite"><b>${src}</b> is compromised. The attacker can now try ${k ? `<b>${k} of the ${all.length - 1}</b> other machines (orange)` : 'no other machines'}.${!flat && open[src].length ? ' Rules still let it reach ' + open[src].join(', ') + (src === 'Web server' ? ' on one port only.' : '.') : ''}</p>`;
      el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { flat = b.dataset.f === '1'; draw(); }); el.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { src = b.dataset.h; draw(); }); }; draw(); },
};
W.grow = el => { let n = 1; const draw = foc => { const all = Array.from({ length: 2 ** n }, (_, v) => v.toString(2).padStart(n, '0')), half = all.length / 2;
  const group = (list, t) => `<div class="half"><b>${t}</b><div>${list.map(p => `<span><i>${p[0]}</i>${p.slice(1)}<small>${parseInt(p, 2)}</small></span>`).join('')}</div></div>`;
  el.innerHTML = `<div class="row"><button data-d="1" ${n === 5 ? 'disabled' : ''}>Add a bit</button><button data-d="-1" ${n === 1 ? 'disabled' : ''}>Remove a bit</button></div><p class="big" aria-live="polite">${n} bit${n > 1 ? 's' : ''}: ${Array(n).fill(2).join(' × ')}${n > 1 ? ' = ' + 2 ** n : ''} patterns</p>
  <div class="halves">${group(all.slice(0, half), n > 1 ? 'New bit is 0' : 'Bit is 0')}${group(all.slice(half), n > 1 ? 'New bit is 1' : 'Bit is 1')}</div><p style="margin:12px 0 0">${n > 1 ? `The ${half} pattern${half > 1 ? 's' : ''} you had before appear${half > 1 ? '' : 's'} twice: once with a 0 in front and once with a 1. That is ${half} × 2 = ${2 ** n}.` : 'One bit makes 2 patterns: 0 and 1. Now add another.'}</p>`;
  el.querySelectorAll('button').forEach(b => b.onclick = () => { n += +b.dataset.d; draw(b.dataset.d); }); if (foc) { const b = el.querySelector(`[data-d="${foc}"]`); (b.disabled ? el.querySelector('button:not(:disabled)') : b).focus(); } }; draw(); };
W.cls = (el, id) => { el.innerHTML = `<label for="${id}">First octet <span class="mono"></span></label><input type="range" id="${id}" min="0" max="255" value="172"><div class="out" aria-live="polite"></div>`;
  const i = el.querySelector('input'), draw = () => { const o = +i.value, k = o < 128 ? 0 : o < 192 ? 1 : o < 224 ? 2 : o < 240 ? 3 : 4, p = [8, 16, 24][k]; el.querySelector('span').textContent = o;
    const note = o === 0 ? 'Set aside: "this network"' : o === 127 ? 'Set aside: loopback' : k === 3 ? 'Multicast, no host addresses' : k === 4 ? 'Reserved' : '';
    el.querySelector('.out').innerHTML = `<p class="big">Class ${'ABCDE'[k]}</p>` + facts({ 'In binary': [...E.bin8(o)].map((b, j) => j <= Math.min(k, 3) ? `<u>${b}</u>` : b).join(''), ...(note ? { Use: note } : { 'Default mask': f(mask(p)) + ' (/' + p + ')', 'Network part': [o, 'x', 'x'].slice(0, p / 8).join('.'), 'Usable hosts': E.num(usable(p)) }) }) + '<p style="margin:12px 0 0">The underlined bits decide the class.</p>'; };
  i.oninput = draw; draw(); };
W.ref = el => { el.innerHTML = window.REFS[+el.dataset.n][1](); el.className = 'ref-card'; el.style.maxWidth = '820px'; el.style.marginBottom = '1.2em'; };
const widgets = () => app.querySelectorAll('[data-w]').forEach((el, i) => { if (el.dataset.w !== 'ref') el.classList.add('w'); W[el.dataset.w](el, 'w' + i); });

function viewStop(n) {
  const s = STOPS[n - 1];
  app.innerHTML = `<div class="sign"><div class="wrap"><div><h1>${n}. ${s.name}</h1><p>${s.topic} ${stars(bestStars(n))}</p></div>${duckSvg()}</div></div>
  <div class="wrap lesson">${s.parts.map(([h, b]) => `<section><h2>${h}</h2>${b}</section>`).join('')}</div>
  <div class="stick"><div class="wrap row"><button class="go" id="go">Start the drill</button><span>10 questions, new numbers every time</span></div></div>`;
  widgets(); $('#go').onclick = () => startDrill(n, E.drill(n, 10));
}

/* ---------- asking a question (drill, sprint and exam share this) ---------- */
let run = null, tick = 0; const dlg = $('#over');
// which phone keyboard to open: digits, digits and a dot, or the full one when the answer needs a slash
const keys = q => /\//.test(q.ans) ? 'text' : /\./.test(q.ans) ? 'decimal' : 'numeric';
function qHtml(q, val) {
  return `<p class="q">${q.q}</p>${q.code ? `<pre>${esc(q.code)}</pre>` : ''}` + (q.kind === 'choice'
    ? `<div class="opts">${q.opts.map((o, i) => `<button data-i="${i}" ${val != null ? `aria-pressed="${val === o}"` : ''}><kbd>${i + 1}</kbd><span>${o}</span></button>`).join('')}</div>`
    : q.kind === 'bits' ? `<div class="bits">${[128, 64, 32, 16, 8, 4, 2, 1].map((b, i) => `<button data-b="${i}" aria-pressed="${!!(val && val[i] === '1')}"><small>${b}</small>${val && val[i] === '1' ? 1 : 0}</button>`).join('')}</div><p style="margin-top:14px"><button class="go" id="sub">Check</button></p>`
    : `<form class="row" id="ansf"><input type="text" id="ans" inputmode="${keys(q)}" enterkeyhint="${val != null ? 'next' : 'done'}" aria-label="Your answer" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${q.hint || 'number'}" value="${esc(val || '')}"><button class="go" id="sub">Check</button></form>`);
}
function wire(q, onAnswer, live) {     // live: report every change instead of waiting for Check
  if (q.kind === 'choice') app.querySelectorAll('.opts button').forEach(b => b.onclick = () => onAnswer(q.opts[+b.dataset.i]));
  else if (q.kind === 'bits') { const bs = [...app.querySelectorAll('.bits button')], read = () => bs.map(b => b.getAttribute('aria-pressed') === 'true' ? '1' : '0').join('');
    bs.forEach(b => b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.lastChild.textContent = on ? 1 : 0; if (live) onAnswer(read()); }); $('#sub').onclick = () => onAnswer(read()); if (live) $('#sub').hidden = true; }
  else { const i = $('#ans'); $('#ansf').onsubmit = e => { e.preventDefault(); if (live) return; if (i.value.trim()) onAnswer(i.value); else i.focus(); }; if (live) { i.oninput = () => onAnswer(i.value); $('#sub').hidden = true; } if (matchMedia('(hover:hover)').matches) i.focus(); }
}
const pretty = (q, a) => q.kind === 'text' && /^like \//.test(q.hint || '') ? '/' + a : a;

/* ---------- drill ---------- */
const CHEER = ['Correct, nice work.', 'That is right.', 'Well done.', 'Yes, you have got it.', 'Exactly right.'], OOPS = ['Not quite. Here is how it works.', 'Easy one to miss. Read the steps below.', 'Close. Check the steps below.', 'Not this time. The steps are below.'];
function startDrill(stop, qs) { run = { mode: 'drill', stop, qs, i: 0, log: [], base: qs.length, hint: false, ref: false, given: null }; drillView(); scrollTo(0, 0); }
function drillView() {
  const r = run, q = r.qs[r.i], done = r.given != null, ok = done && E.check(q, r.given), extra = r.i >= r.base;
  const say = done ? (ok ? CHEER : OOPS)[(r.i + r.log.length) % (ok ? CHEER : OOPS).length] : r.hint ? hintFor(q) : extra ? 'Another go at one you missed. It does not change your stars.' : r.i ? `Question ${r.i + 1} of ${r.base}.` : 'I am Plumb. Take your time, there is no clock here.';
  app.innerHTML = `<div class="wrap quiz"><div class="guide">${scene(done ? ok ? 'ok' : 'no' : '')}<p>${say}</p></div><div>
    <div class="stakes" role="img" aria-label="Question ${r.i + 1} of ${r.qs.length}">${r.qs.map((_, i) => `<i class="${i < r.log.length ? r.log[i] ? 'y' : 'x' : i === r.i ? 'cur' : ''}"></i>`).join('')}</div>${qHtml(q, done ? String(r.given) : null)}
    ${done ? `<div class="why" id="why" tabindex="-1"><h3 class="${ok ? 'y' : 'x'}">${ok ? 'Correct' : `Not quite. The answer is ${pretty(q, q.ans)}`}</h3><ol>${q.why.map(w => `<li>${w}</li>`).join('')}</ol><button class="go" id="next">${r.i + 1 < r.qs.length ? 'Next' : 'See how I did'}</button></div>`
      : `<p class="row" style="margin-top:18px">${r.hint ? '' : '<button id="hint">Remind me of the method</button>'}<a class="plain btn" href="${r.stop ? '#stop-' + r.stop : '#map'}" id="quit">Leave drill</a></p>`}
    <div class="refbox"><button id="reft" aria-expanded="${!!r.ref}" aria-controls="refc">${r.ref ? 'Hide reference image' : 'Show reference image'}</button><div class="ref-card" id="refc" ${r.ref ? '' : 'hidden'}>${refHtml(q)}</div></div></div></div>`;
  $('#reft').onclick = e => { r.ref = !r.ref; $('#refc').hidden = !r.ref; e.target.setAttribute('aria-expanded', r.ref); e.target.textContent = r.ref ? 'Hide reference image' : 'Show reference image'; };
  if (done) {
    app.querySelectorAll('.opts button').forEach(b => { const o = q.opts[+b.dataset.i]; b.disabled = true; b.removeAttribute('aria-pressed'); if (o === q.ans) b.classList.add('right'); else if (o === r.given) b.classList.add('wrong'); });
    app.querySelectorAll('.bits button,#ans,#sub').forEach(b => b.disabled = true);
    $('#next').onclick = drillNext; $('#why').focus({ preventScroll: true }); $('#why').scrollIntoView({ block: 'nearest' });
  } else { wire(q, drillAnswer); $('#quit').onclick = e => { e.preventDefault(); run = null; go(r.stop ? '#stop-' + r.stop : '#map'); }; if ($('#hint')) $('#hint').onclick = () => { const v = $('#ans') && $('#ans').value; r.hint = true; drillView(); if (v) $('#ans').value = v; }; }
}
function drillAnswer(a) {
  const r = run, q = r.qs[r.i]; if (r.given != null) return; r.given = a; const ok = E.check(q, a), extra = r.i >= r.base; r.log.push(ok);
  tally(q.stop, ok); if (ok) gain(r.hint || extra ? 5 : 10); beep(ok ? 'happy' : 'angry');
  if (!ok && !extra && r.qs.length < r.base + 3) r.qs.push(E.make(q.stop, q.type));
  save(); drillView();
}
function drillNext() { const r = run; r.i++; r.given = null; r.hint = false; if (r.i < r.qs.length) { drillView(); scrollTo(0, 0); } else drillEnd(); }
function drillEnd() {
  const r = run, right = r.log.slice(0, r.base).filter(Boolean).length, pct = Math.round(right / r.base * 100), st = starsFor(pct), n = r.stop; run = null;
  if (n) { const s = P.stops[n]; if (pct > s.best) s.best = pct; save(); } if (st) beep('win');
  if (n && st && !P.won && allDone()) { P.won = today(); P.at = 14; save(); lastDrill = `Your last drill: ${right} of ${r.base} right.`; return go('#finale'); }
  const nx = n && n < 14 ? STOPS[n] : null;
  app.innerHTML = `<div class="wrap quiz"><div class="guide">${scene(st ? 'ok' : 'no')}<p>${st === 3 ? 'Perfect. I am telling the other ducks.' : st ? 'Flag planted.' : 'A flag takes 70%. The lesson is one tap away.'}</p></div><div><h1>${right} of ${r.base} right</h1><p class="big">${stars(st)}</p>
    <p>${st === 3 ? 'Nothing left to fix here.' : st ? 'The stop is flagged. Come back for more stars any time.' : 'Read the lesson once more, then try fresh questions.'}</p>
    <div class="row">${nx && st ? `<a class="btn go" id="onward" href="#stop-${nx.n}">On to ${nx.name}</a>` : ''}${n ? `<button id="again" class="${st ? '' : 'go'}">Drill again</button><a class="btn" href="#stop-${n}" id="les">Back to the lesson</a>` : ''}<a class="btn" href="#map" id="tomap">Map</a></div></div></div>`;
  if (n) { $('#again').onclick = () => startDrill(n, E.drill(n, 10)); $('#les').onclick = e => { e.preventDefault(); go('#stop-' + n); }; }
  if ($('#onward')) $('#onward').onclick = e => { e.preventDefault(); trip = { from: n, to: nx.n }; go('#map'); };
  $('#tomap').onclick = e => { e.preventDefault(); go('#map'); }; scrollTo(0, 0);
}

/* ---------- sprint ---------- */
function viewSprint() {
  const core = [2, 4, 5, 6, 7, 8], seen = STOPS.filter(s => (P.stops[s.n] || {}).seen).map(s => s.n);
  app.innerHTML = `<div class="wrap"><h1>Sprint</h1><div class="track">${duckSvg()}<b class="t">90</b><b class="s">Best ${P.sprint}</b><i class="flagbest"></i></div>
  <p>Answer as many as you can in 90 seconds. Each right answer is worth 10 times your streak, up to 5 times. A miss resets the streak and costs 5 seconds.</p>
  <div class="row"><button class="go" data-s="${core}">Core subnetting</button><button data-s="${STOPS.map(s => s.n)}">Everything</button>${seen.length > 1 ? `<button data-s="${seen}">Only stops I have tried</button>` : ''}</div></div>`;
  app.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { run = { mode: 'sprint', pool: b.dataset.s.split(',').map(Number), end: Date.now() + 90000, score: 0, streak: 0, n: 0, right: 0, last: '', lock: false }; sprintQ(); clearInterval(tick); tick = setInterval(sprintTick, 200); });
}
function sprintQ() {
  const r = run; do r.q = E.make(E.pick(r.pool)); while (r.q.kind !== 'choice' || r.q.code || r.q.q === r.last); r.last = r.q.q; r.lock = false;
  app.innerHTML = `<div class="wrap"><div class="track">${duckSvg()}<b class="t"></b><b class="s"></b><i class="flagbest"></i></div>${qHtml(r.q)}<p id="fb" role="status" style="min-height:3.2em;margin-top:14px"></p></div>`;
  wire(r.q, sprintA); sprintTick();
}
function sprintTick() { const r = run; if (!r || r.mode !== 'sprint') return clearInterval(tick); if (dlg.open) return; const left = Math.max(0, Math.ceil((r.end - Date.now()) / 1000)); $('.track .t').textContent = left; $('.track .s').textContent = `${r.score}${r.streak > 1 ? `  x${Math.min(5, r.streak)}` : ''}`;
  $('.track svg').style.left = `calc((100% - 130px) * ${Math.min(1, r.score / Math.max(P.sprint, 200))})`; if (!left) sprintEnd(); }
function sprintA(a) {
  const r = run; if (r.lock) return; r.lock = true; const ok = a === r.q.ans; r.n++; tally(r.q.stop, ok);
  if (ok) { r.streak++; r.right++; r.score += 10 * Math.min(5, r.streak); } else { r.streak = 0; r.end -= 5000; } beep(ok ? 'happy' : 'angry'); $('.track svg').outerHTML = duckSvg(ok ? 'ok' : 'no');
  app.querySelectorAll('.opts button').forEach(b => { b.disabled = true; const o = r.q.opts[+b.dataset.i]; if (o === r.q.ans) b.classList.add('right'); else if (o === a) b.classList.add('wrong'); });
  if (!ok) $('#fb').innerHTML = r.q.why[r.q.why.length - 1]; sprintTick(); setTimeout(() => { if (run === r) sprintQ(); }, ok ? 600 : 2200); if (ok) r.end += 250;
}
function sprintEnd() {
  clearInterval(tick); const r = run; run = null; const best = r.score > P.sprint; if (best) P.sprint = r.score; gain(Math.round(r.score / 10)); save(); beep('win');
  app.innerHTML = `<div class="wrap quiz"><div class="guide">${scene(best ? 'ok' : '')}<p>${best ? 'A new island record.' : `Your best is still ${P.sprint}.`}</p></div><div><h1>${r.score} points</h1><p>${r.right} right out of ${r.n}.</p><div class="row"><button class="go" id="ag">Run again</button><a class="btn" href="#map">Map</a></div></div></div>`; $('#ag').onclick = viewSprint;
}

/* ---------- carve ---------- */
const TINT = ['#f7c93f', '#f2a65a', '#9ad5e8', '#f4a6a0', '#d5b8ec', '#ffe9a8', '#a8e0c8', '#f7b7d5', '#e3d0a5'];
const rect = (o, p) => { let x = 0, y = 0, w = 16, h = 16; for (let b = 7; b >= 32 - p; b--) { const on = o >> b & 1; if (w <= h) { h /= 2; if (on) y += h; } else { w /= 2; if (on) x += w; } } return [x, y, w, h]; };
function startCarve(lv) { const L = E.carveLevel(lv); run = { mode: 'carve', L, plots: [{ o: 0, p: 24, j: null }], tool: 'cut', job: null, undo: [], msg: 'Tap the land to cut it in half. Tap a client, then a plot, to place them.' }; carveView(); }
function carveView() {
  const r = run, L = r.L, placed = j => r.plots.find(t => t.j === j), left = L.jobs.filter((_, i) => !placed(i)).length;
  app.innerHTML = `<div class="wrap"><div class="row" style="justify-content:space-between"><h1 style="margin:0">Carve, level ${L.lv}</h1><span class="mono">${f(L.base)}/24</span></div><p id="cmsg" role="status" style="margin:10px 0 14px;min-height:3em">${r.msg}</p>
  <div class="carve"><div class="land">${r.plots.map((t, i) => { const [x, y, w, h] = rect(t.o, t.p), J = t.j != null && L.jobs[t.j], q = v => v / .16 + '%';
    return `<button class="plot ${J ? 'taken' : ''} ${t.p > 28 ? 'tiny' : ''}" data-i="${i}" style="left:${q(x)};top:${q(y)};width:${q(w)};height:${q(h)};${J ? '--tint:' + TINT[t.j % 9] : ''}" aria-label="Plot .${t.o}/${t.p}${J ? ', ' + J.name : ', empty'}">${t.p > 29 ? `.${t.o}` : `.${t.o}/${t.p}`}${J ? (t.p < 30 ? `<span>${J.name}</span>` : '') : L.lv < 3 && t.p < 29 ? `<span>${usable(t.p)} hosts</span>` : ''}</button>`; }).join('')}</div>
  <div class="side"><div class="row tools"><button data-t="cut" aria-pressed="${r.tool === 'cut'}">Cut</button><button data-t="join" aria-pressed="${r.tool === 'join'}">Join</button><button id="undo" ${r.undo.length ? '' : 'disabled'}>Undo</button><button id="clear" ${r.undo.length ? '' : 'disabled'}>Clear</button></div>
  <h2 class="cl">Clients</h2><div class="jobs">${L.jobs.map((J, i) => { const t = placed(i); return `<button data-j="${i}" class="${t ? 'set' : ''}" aria-pressed="${r.tool === 'place' && r.job === i}"><span>${J.name}</span><span class="mono">${t ? `.${t.o}/${t.p}` : J.hosts + ' hosts'}</span></button>`; }).join('')}</div>
  <div class="row fin"><button class="go" id="file" ${left ? 'disabled' : ''}>Finish the plan</button> <button class="plain" id="fresh">New land</button></div></div></div></div>`;
  const cur = $('.jobs [aria-pressed=true]'), strip = $('.jobs'); if (cur && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = cur.offsetLeft - strip.offsetLeft - 20;
  const snap = () => { r.undo.push(JSON.stringify(r.plots)); if (r.undo.length > 60) r.undo.shift(); };
  app.querySelectorAll('.plot').forEach(b => b.onclick = () => {
    const t = r.plots[+b.dataset.i];
    if (r.tool === 'place' && r.job != null) { const J = L.jobs[r.job];
      if (t.j != null) r.msg = `${L.jobs[t.j].name} already owns that plot.`;
      else if (usable(t.p) < J.hosts) { r.msg = `Too small. A /${t.p} has 2<sup>${32 - t.p}</sup> − 2 = ${usable(t.p)} usable, and ${J.name} needs ${J.hosts}.`; beep('no'); }
      else { snap(); const o = placed(r.job); if (o) o.j = null; t.j = r.job; const waste = t.p !== J.p; r.msg = `${J.name} is on .${t.o}/${t.p}. ` + (waste ? `It fits, but half this plot would do.` : 'Best fit.'); beep('ok'); const nx = L.jobs.findIndex((_, i) => !placed(i)); r.job = nx < 0 ? null : nx; if (nx < 0) r.tool = 'cut'; } }
    else if (t.j != null) { snap(); r.msg = `${L.jobs[t.j].name} moved out.`; r.job = t.j; t.j = null; r.tool = 'place'; }
    else if (r.tool === 'join') { const tw = t.p > 24 && r.plots.find(x => x.p === t.p && x.o === (t.o ^ size(t.p)) && x.j == null); if (t.p === 24) r.msg = 'This is the whole /24 already.'; else if (!tw) r.msg = `.${t.o}/${t.p} can only join its twin, .${t.o ^ size(t.p)}/${t.p}, and that twin must be whole and empty.`; else { snap(); r.plots = r.plots.filter(x => x !== tw && x !== t).concat({ o: Math.min(t.o, tw.o), p: t.p - 1, j: null }); r.msg = `Joined into .${Math.min(t.o, tw.o)}/${t.p - 1}. One bit handed back to the hosts.`; } }
    else if (t.p === 30) r.msg = 'A /30 is the smallest plot here: network, two hosts, broadcast.';
    else { snap(); const s = size(t.p + 1); r.plots = r.plots.filter(x => x !== t).concat({ o: t.o, p: t.p + 1, j: null }, { o: t.o + s, p: t.p + 1, j: null }); r.msg = `One more network bit: two /${t.p + 1} plots, .${t.o} and .${t.o + s}, with ${usable(t.p + 1)} hosts each.`; }
    r.plots.sort((a, b) => a.o - b.o); carveView(); });
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { r.tool = b.dataset.t; r.job = null; r.msg = r.tool === 'cut' ? 'Tap an empty plot to cut it in half.' : 'Tap an empty plot to join it to its twin.'; carveView(); });
  app.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { r.job = +b.dataset.j; r.tool = 'place'; r.msg = `Now tap a plot for ${L.jobs[r.job].name}. It needs ${L.jobs[r.job].hosts} hosts.`; carveView(); });
  $('#undo').onclick = () => { r.plots = JSON.parse(r.undo.pop()); r.msg = 'Undone.'; carveView(); };
  $('#clear').onclick = () => { snap(); r.plots = [{ o: 0, p: 24, j: null }]; r.tool = 'cut'; r.job = null; r.msg = 'A clean /24.'; carveView(); };
  $('#fresh').onclick = () => startCarve(L.lv); $('#file').onclick = carveCheck;
}
function carveCheck() {                // the plan is finished once the player can read a boundary off it
  const r = run, L = r.L, t = E.pick(r.plots.filter(x => x.j != null)), J = L.jobs[t.j], k = E.pick(['broadcast', 'last', 'mask']);
  const [q, ans, why] = { broadcast: ['broadcast address', f(L.base + t.o + size(t.p) - 1), `Next plot starts at .${t.o + size(t.p)}, so the broadcast is one less.`], last: ['last usable host address', f(L.base + t.o + size(t.p) - 2), `The broadcast is .${t.o + size(t.p) - 1}, so the last host is one less.`], mask: ['mask in dotted decimal', f(mask(t.p)), `256 − ${size(t.p)} = ${256 - size(t.p)} in the last octet.`] }[k];
  r.check = { kind: 'text', q: `One last check: ${J.name} is on ${f(L.base + t.o)}/${t.p}. What is its ${q}?`, ans, why: [why], stop: 9, hint: 'like 255.255.255.0' };
  if (k !== 'mask') r.check.hint = 'full address'; carveAsk();
}
function carveAsk() { app.innerHTML = `<div class="wrap quiz"><div class="guide">${scene('')}<p>Answer this and your plan is finished.</p></div><div>${qHtml(run.check)}</div></div>`; wire(run.check, carveEnd); }
function carveEnd(a) {
  const r = run, L = r.L, ok = E.check(r.check, a), loose = r.plots.filter(t => t.j != null && t.p !== L.jobs[t.j].p), st = Math.max(1, 3 - (ok ? 0 : 1) - (loose.length ? 1 : 0)); run = null; tally(9, ok);
  P.carve = Math.max(P.carve, L.lv); gain(20 + 10 * st); save(); beep(ok ? 'happy' : 'angry'); const free = r.plots.filter(t => t.j == null).reduce((s, t) => s + size(t.p), 0);
  app.innerHTML = `<div class="wrap"><div class="row"><div class="react">${scene(ok ? 'ok' : 'no')}</div><div><h1>Plan finished</h1><p class="big">${stars(st)}</p></div></div><p>${ok ? 'Boundary check correct.' : `Boundary check: the answer was <code>${r.check.ans}</code>. ${r.check.why[0]}`} ${loose.length ? `${loose.map(t => L.jobs[t.j].name).join(' and ')} got more land than needed.` : 'Every client has a best-fit subnet.'} ${free} of 256 addresses are still free.</p>
  <div class="scroll"><table class="stack"><thead><tr><th>Client</th><th>Network</th><th>Mask</th><th>Hosts</th><th>Broadcast</th></tr></thead><tbody>${r.plots.filter(t => t.j != null).map(t => { const n = L.base + t.o; return `<tr><td>${L.jobs[t.j].name} (${L.jobs[t.j].hosts})</td><td class="mono">${f(n)}/${t.p}</td><td class="mono">${f(mask(t.p))}</td><td class="mono">${f(n + 1)} to ${f(n + size(t.p) - 2)}</td><td class="mono">${f(n + size(t.p) - 1)}</td></tr>`; }).join('')}</tbody></table></div>
  <div class="row"><button class="go" id="nl">Level ${L.lv + 1}</button><button id="sl">Level ${L.lv} again</button><a class="btn" href="#map">Map</a></div></div>`;
  $('#nl').onclick = () => startCarve(L.lv + 1); $('#sl').onclick = () => startCarve(L.lv); scrollTo(0, 0);
}

/* ---------- exam ---------- */
function viewExam() {
  app.innerHTML = `<div class="wrap"><h1>Practice exam</h1><p>No hints and no feedback until you hand it in. You can move around, change answers and flag questions. The blends are my own, weighted toward what each exam's published objectives ask for. They are not official questions, and the score is not a prediction.</p>
  <div class="modes" style="border-radius:12px"><div class="wrap"><div><h2>CCNA</h2><p>25 questions in 35 minutes. Subnet math, design, troubleshooting, ACL wildcards and route choice.</p><button class="go" data-e="ccna">Start CCNA</button>${P.exam.ccna ? `<p style="margin-top:12px">Best so far: ${P.exam.ccna}%</p>` : ''}</div>
  <div><h2>Security+</h2><p>20 questions in 20 minutes. Segmentation, firewall rules, ACLs and enough math to read an address range.</p><button class="go" data-e="sec">Start Security+</button>${P.exam.sec ? `<p style="margin-top:12px">Best so far: ${P.exam.sec}%</p>` : ''}</div></div></div></div>`;
  app.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const X = E.EXAMS[b.dataset.e]; run = { mode: 'exam', id: b.dataset.e, qs: E.mix(X.stops), a: {}, fl: {}, i: 0, end: Date.now() + X.mins * 60000 }; examQ(); });
}
function examQ() {
  const r = run, q = r.qs[r.i], n = r.qs.length; clearInterval(tick); tick = setInterval(examTick, 500);
  const nav = () => r.qs.map((_, i) => `<button data-n="${i}" class="${r.a[i] ? 'has' : ''} ${r.fl[i] ? 'flag' : ''}" ${i === r.i ? 'aria-current="true"' : ''} aria-label="Question ${i + 1}${r.a[i] ? ', answered' : ''}${r.fl[i] ? ', flagged' : ''}">${i + 1}</button>`).join('');
  app.innerHTML = `<div class="wrap"><div class="row" style="justify-content:space-between;margin-bottom:16px"><b>Question ${r.i + 1} of ${n}</b><b id="clock" class="mono"></b></div>${qHtml(q, r.a[r.i] || '')}
  <div class="row" style="margin-top:22px"><button id="prev" ${r.i ? '' : 'disabled'}>Previous</button><button id="nxt" ${r.i < n - 1 ? '' : 'disabled'}>Next</button><button id="fl" aria-pressed="${!!r.fl[r.i]}">Flag</button></div><div class="qnav">${nav()}</div><button class="go" id="hand">Hand it in</button></div>`;
  const bind = () => app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { r.i = +b.dataset.n; examQ(); }), renav = () => { $('.qnav').innerHTML = nav(); bind(); }; bind();
  wire(q, a => { if (String(a).trim() && a !== '00000000') r.a[r.i] = a; else delete r.a[r.i]; if (q.kind === 'choice') app.querySelectorAll('.opts button').forEach(b => b.setAttribute('aria-pressed', q.opts[+b.dataset.i] === a)); renav(); }, true);
  $('#prev').onclick = () => { r.i--; examQ(); }; $('#nxt').onclick = () => { r.i++; examQ(); }; if ($('#ansf')) $('#ansf').onsubmit = e => { e.preventDefault(); if (r.i < n - 1) { r.i++; examQ(); } };
  $('#fl').onclick = e => { r.fl[r.i] = !r.fl[r.i]; e.target.setAttribute('aria-pressed', r.fl[r.i]); renav(); };
  $('#hand').onclick = e => { const k = n - Object.keys(r.a).length; if (k && !e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = `${k} unanswered. Tap again to hand in`; } else examEnd(); }; examTick();
}
function examTick() { const r = run; if (!r || r.mode !== 'exam') return clearInterval(tick); if (dlg.open) return; const s = Math.max(0, Math.round((r.end - Date.now()) / 1000)); $('#clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (!s) examEnd(); }
function examEnd() {
  clearInterval(tick); const r = run; run = null; const by = {}; let right = 0;
  const res = r.qs.map((q, i) => { const ok = r.a[i] != null && E.check(q, r.a[i]); right += ok; tally(q.stop, ok); const b = by[q.stop] = by[q.stop] || [0, 0]; b[1]++; if (ok) b[0]++; return ok; });
  const pct = Math.round(right / r.qs.length * 100); P.exam[r.id] = Math.max(P.exam[r.id] || 0, pct); gain(right * 10); save(); beep('win');
  const rows = Object.entries(by).map(([n, [a, b]]) => ({ n: +n, a, b, v: a / b })).sort((x, y) => x.v - y.v), low = rows.filter(x => x.v < 1).slice(0, 3);
  app.innerHTML = `<div class="wrap"><h1>${pct}% on ${E.EXAMS[r.id].name}</h1><p>${right} of ${r.qs.length} right. ${pct >= 90 ? 'You are reading networks fluently. Keep it warm with a sprint every day or two.' : pct >= 75 ? 'Solid. Close the gaps below and sit another.' : 'Work through the stops below, then sit a fresh paper.'}</p>
  ${low.length ? `<div class="row" style="margin-bottom:26px">${low.map((x, i) => `<a class="btn ${i ? '' : 'go'}" href="#stop-${x.n}">Review ${STOPS[x.n - 1].name}</a>`).join('')}</div>` : ''}
  <h2>By topic</h2>${rows.map(x => `<div class="bar ${x.v < .7 ? 'low' : ''}"><span>${E.SKILL[x.n]}</span><div><i style="width:${x.v * 100}%"></i></div><b>${x.a} of ${x.b}</b></div>`).join('')}
  <h2 style="margin-top:34px">Every question</h2>${r.qs.map((q, i) => `<details ${res[i] ? '' : 'open'}><summary>${i + 1}. ${res[i] ? 'Right' : r.a[i] ? 'Wrong' : 'Not answered'}: ${E.SKILL[q.stop]}</summary><div style="padding:10px 0"><p>${q.q}</p>${q.code ? `<pre>${esc(q.code)}</pre>` : ''}<p>${res[i] || !r.a[i] ? '' : `You said <b>${esc(r.a[i])}</b>. `}Answer: <b>${pretty(q, q.ans)}</b></p><ul>${q.why.map(w => `<li>${w}</li>`).join('')}</ul></div></details>`).join('')}
  <div class="row" style="margin-top:24px"><button class="go" id="ag">Another paper</button><a class="btn" href="#map">Map</a></div></div>`; $('#ag').onclick = viewExam; scrollTo(0, 0);
}

/* ---------- finale: once, when the 14th flag goes up, and again from the map ---------- */
const FIRE = ['#f7c93f', '#ff6b5e', '#7fd35c', '#5fd6e6', '#ffffff', '#f7b7d5'];
function fireworks(cv, ms) {
  const g = cv.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; cv.width = w * k; cv.height = h * k; g.scale(k, k);
  const burst = (x, y, r, c) => Array.from({ length: 46 }, (_, i) => { const a = i / 46 * Math.PI * 2, v = r * (.55 + Math.random() * .45); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c }; });
  const spot = () => burst(w * (.08 + Math.random() * .84), h * (.1 + Math.random() * .36), Math.min(w, 900) * .16, E.pick(FIRE));
  const dot = (x, y, c, a, s) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); };
  if (calm.matches) { [[.14, .24], [.5, .14], [.86, .26]].forEach(([x, y], i) => burst(w * x, h * y, 60, FIRE[i]).forEach(p => dot(p.x + p.vx, p.y + p.vy, p.c, .9, 2.4))); return; }
  let live = [], next = 0; const t0 = performance.now();
  const frame = now => { const t = now - t0; if (!cv.isConnected) return; g.globalAlpha = 1; g.clearRect(0, 0, w, h);
    if (t > next && t < ms) { live.push({ t, p: spot() }); next = t + 260 + Math.random() * 420; }
    live = live.filter(b => t - b.t < 1700); for (const b of live) { const u = (t - b.t) / 1700, d = 1 - (1 - u) ** 3; for (const p of b.p) for (let j = 0; j < 3; j++) { const e = Math.max(0, d - j * .05); dot(p.x + p.vx * e, p.y + p.vy * e + 46 * u * u, p.c, (1 - u) ** .6 * (1 - j * .3), 2.8 - j * .6); } }
    if (t < ms || live.length) walk = requestAnimationFrame(frame); };
  walk = requestAnimationFrame(frame);
}
function finaleSvg() {
  const flags = STOPS.map((s, i) => { const x = 150 + i * 70 + (i > 6 ? -10 : 0), y = 322 - Math.sin((i + .5) / 14 * Math.PI) * 74; return i === 6 || i === 7 ? '' : `<path d="M${x} ${y + 12}v-52" stroke="#10302f" stroke-width="4"/><path d="M${x + 1} ${y - 40}l30 10-30 11z" fill="#e5392f"/>`; }).join('');
  return `<svg viewBox="0 0 1200 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 330h1200v100H0z" fill="#0f5f68"/><path d="M40 372q130-116 560-120 430 4 560 120-240 40-560 40T40 372z" fill="#a08b57"/><path d="M70 364q130-106 530-108 400 2 530 108-240 30-530 30T70 364z" fill="#2f7d4a"/><path d="M330 300q120-60 270-58 150-2 270 58-120 26-270 26t-270-26z" fill="#3b9358"/>${flags}
  <ellipse cx="600" cy="322" rx="84" ry="11" fill="#0004"/><g transform="translate(518 148) scale(1.25)"><g class="dance">${duck('ok')}</g></g>
  <g stroke="#10302f" stroke-width="4"><path d="M468 318V196M732 318V196"/></g><path d="M469 196l-44 15 44 16zM733 196l44 15-44 16z" fill="#f7c93f"/></svg>`;
}
function viewFinale() {
  const done = STOPS.filter(x => bestStars(x.n)).length;
  if (done < 14) { app.innerHTML = `<div class="wrap"><h1>The finale is waiting</h1><p>Plant a flag on all 14 stops to unlock it. You have ${done} so far.</p><a class="btn go" href="#stop-${nextStop()}">Go to ${STOPS[nextStop() - 1].name}</a></div>`; return; }
  if (!P.won) { P.won = today(); save(); }
  const st = STOPS.reduce((k, x) => k + bestStars(x.n), 0), seen = STOPS.reduce((k, x) => k + P.stops[x.n].seen, 0), right = STOPS.reduce((k, x) => k + P.stops[x.n].right, 0);
  const [y, m, d] = P.won.split('-').map(Number), date = new Date(y, m - 1, d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const weak = STOPS.filter(x => acc(x.n) != null && acc(x.n) < 1).sort((a, b) => acc(a.n) - acc(b.n)).slice(0, 3);
  const stat = [['Rank', rankOf(P.xp)], ['XP', E.num(P.xp)], ['Stars', `${st} of 42`], ['Accuracy', seen ? Math.round(right / seen * 100) + '%' : 'Not yet'], ['Best Sprint', P.sprint || 'Not yet'], ['Best CCNA practice', P.exam.ccna ? P.exam.ccna + '%' : 'Not yet'], ['Best Security+ practice', P.exam.sec ? P.exam.sec + '%' : 'Not yet']];
  app.innerHTML = `<div class="finale">${finaleSvg()}<canvas id="fw" aria-hidden="true"></canvas><div class="ftext"><h1>You surveyed the whole island</h1><p>All 14 flags are up. ${lastDrill}</p><button id="encore">Celebrate again</button></div></div>
  <div class="wrap"><section class="cert" aria-label="Certificate"><svg class="seal" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="17" fill="#e5392f"/><circle cx="17" cy="17" r="14" fill="none" stroke="#fff" stroke-width="1"/><path d="M10 24V9l14 5-12 5" fill="#f7c93f" stroke="#10302f" stroke-width="1.500" stroke-linejoin="round"/></svg>
    <h2>Master of the Island</h2><p class="who" id="who"></p><p>planted a flag on all 14 stops of Subnet Surveyor, from binary to secure segmentation.</p><dl>${stat.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="fine">Finished ${date}. A keepsake from the game, not a professional certification.</p></section>
  <p class="row certname"><label for="myname">Name on the certificate</label><input type="text" id="myname" maxlength="40" autocomplete="off" placeholder="Your name"></p>
  <h2 style="margin-top:36px">What to do next</h2><div class="next"><div><h3>${weak.length ? 'Sharpen your weakest topics' : 'Nothing left to fix'}</h3>${weak.length ? `<ul class="weak">${weak.map(x => `<li><a href="#stop-${x.n}">${x.name}</a> <span>${Math.round(acc(x.n) * 100)}% right</span></li>`).join('')}</ul><button class="go" id="drill3">Drill ${weak.length > 1 ? 'these together' : 'this one'}</button>` : '<p>Every answer so far was right. Keep it fresh with a Sprint.</p><a class="btn go" href="#sprint">Sprint</a>'}</div>
    <div><h3>Sit a practice exam</h3><p>Timed, with no hints, in a CCNA or Security+ blend. You get a report by topic at the end.</p><a class="btn" href="#exam">Go to the exams</a></div>${st < 42 ? `<div><h3>Collect every star</h3><p>${42 - st} star${42 - st > 1 ? 's' : ''} left. A perfect drill earns all three.</p><a class="btn" href="#map">Back to the map</a></div>` : '<div><h3>All 42 stars</h3><p>There are none left to collect.</p><a class="btn" href="#map">Back to the map</a></div>'}</div></div>`;
  const who = $('#who'), nm = $('#myname'), put = () => who.textContent = P.name.trim() || 'The surveyor'; nm.value = P.name; put(); nm.oninput = () => { P.name = nm.value.slice(0, 40); put(); save(); };
  if ($('#drill3')) $('#drill3').onclick = () => { const w = weak.map(x => x.n); startDrill(0, E.mix(Array.from({ length: 10 }, (_, i) => w[i % w.length]))); };
  const party = () => { cancelAnimationFrame(walk); const f = $('.finale'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); beep('finale'); fireworks($('#fw'), 9000); };
  $('#encore').onclick = party; lastDrill = ''; party();
}

/* ---------- field guide ---------- */
function viewGuide() {
  const rows = Array.from({ length: 25 }, (_, i) => 32 - i);
  app.innerHTML = `<div class="sign"><div class="wrap"><div><h1>Field guide</h1><p>Everything to know by heart, and a calculator to check your working.</p></div>${duckSvg()}</div></div><div class="wrap lesson">
  <section><h2>Check your working</h2><div data-w="calc"></div></section>
  <section><h2>Any subnet question in four steps</h2><ol><li>Find the octet where the mask is not 255.</li><li>256 − that octet = block size.</li><li>Count up in blocks. The multiple at or below the address is the <b>network</b>.</li><li>Next multiple minus 1 is the <b>broadcast</b>. The hosts are everything between.</li></ol></section>
  <section><h2>Write this on your scratch paper first</h2><div class="scroll"><table class="ref" style="min-width:560px"><tbody><tr><th>Block size</th>${[128, 64, 32, 16, 8, 4, 2, 1].map(x => `<td class="mono">${x}</td>`).join('')}</tr><tr><th>Mask octet</th>${[128, 192, 224, 240, 248, 252, 254, 255].map(x => `<td class="mono">${x}</td>`).join('')}</tr>${[[2, 9], [3, 17], [4, 25]].map(([o, s]) => `<tr><th>Prefix, octet ${o}</th>${[...Array(8).keys()].map(i => `<td class="mono">/${s + i}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
  <section><h2>Every prefix from /32 to /8</h2><div class="scroll"><table class="ref" style="min-width:600px"><thead><tr><th>Prefix</th><th>Mask</th><th>Wildcard</th><th>Block size</th><th>Usable hosts</th></tr></thead><tbody>${rows.map(p => `<tr class="mono"><td><b>/${p}</b></td><td>${f(mask(p))}</td><td>${f(wild(p))}</td><td>${E.block(p).step}</td><td>${E.num(usable(p))}</td></tr>`).join('')}</tbody></table></div></section>
  <section><h2>What each exam asks for</h2><p>Checked against the published objectives in December 2026.</p><h3>CCNA (200-301)</h3><p>Version 1.1 can be taken until February 2, 2027. Version 2.0 starts on February 3, 2027 and moves from configuring toward <b>troubleshooting</b> IPv4 addressing and subnetting, public and private. It also covers DHCP and relay, reading a routing table, static routes, OSPF, NAT and IPv4 ACLs. All 14 stops matter. Subnetting must be quick and without a calculator.</p><h3>Security+ (SY0-701 and SY0-801)</h3><p>SY0-801 launched in November 2026. SY0-701 in English runs until June 11, 2027. Neither lists subnet calculations as an objective. They ask about <b>segmentation, security zones and firewalls</b>, and SY0-701 also names screened subnets and access lists. Concentrate on stops 3, 10, 11 and 14, plus enough of 5 and 6 to read an address range.</p><p>This game covers subnetting and the topics that touch it. Both exams cover far more, so use it beside a full course.</p></section></div>`;
  widgets();
}

// on phones a table row becomes a block, so each cell needs its column's name
const labelCells = () => app.querySelectorAll('.stack').forEach(t => { const h = [...t.querySelectorAll('th')].map(x => x.textContent); t.querySelectorAll('tbody tr').forEach(r => [...r.cells].forEach((d, i) => { if (!d.dataset.l) d.dataset.l = h[i]; })); });
new MutationObserver(labelCells).observe(app, { childList: true });

/* ---------- routing, keys, start ---------- */
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function route() {
  run = null; clearInterval(tick); cancelAnimationFrame(walk); clearTimeout(walkT); if (['journey', 'finale'].includes(Sound.last)) Sound.stop(); const h = location.hash.slice(1), m = h.match(/^stop-(\d+)$/), n = m && +m[1];
  app.style.minHeight = '';
  if (n >= 1 && n <= 14) viewStop(n); else if (h === 'carve') startCarve(P.carve + 1); else (({ sprint: viewSprint, exam: viewExam, guide: viewGuide, finale: viewFinale })[h] || viewMap)();
  document.querySelectorAll('nav a').forEach(a => { const on = a.hash === '#' + (['carve', 'sprint', 'exam', 'guide'].includes(h) ? h : 'map'); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
// starting over is offered on every screen, and only happens after a clear yes
let asked = 0;
$('#restart').onclick = () => { const st = STOPS.reduce((k, x) => k + bestStars(x.n), 0); $('#overwhat').textContent = P.xp || st ? `This erases your ${E.num(P.xp)} XP, ${st} star${st === 1 ? '' : 's'}, Carve levels and best scores in this browser. It can't be undone.` : 'You have no saved progress yet, so this just takes you back to the first stop.'; asked = Date.now(); dlg.showModal(); $('#keep').focus(); };
$('#keep').onclick = () => dlg.close();
dlg.onclose = () => { if (run && run.end) run.end += Date.now() - asked; asked = 0; };   // the clock waits while you decide
$('#erase').onclick = () => { run = null; dlg.close(); P = Object.assign(blank(), { epoch: Date.now(), mute: P.mute, name: P.name }); save(); go('#map'); toast('Fresh start. Good luck!'); };
document.querySelectorAll('nav a,.logo').forEach(a => a.addEventListener('click', () => { if (a.hash === location.hash) route(); }));
addEventListener('keydown', e => {
  if (dlg.open || e.ctrlKey || e.metaKey || e.altKey || !run || e.target.matches('input')) return;
  if (/^[1-4]$/.test(e.key)) { const b = app.querySelector(`.opts button[data-i="${e.key - 1}"]`); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
  else if (e.key === 'Enter' && $('#next') && e.target !== $('#next')) { e.preventDefault(); $('#next').click(); }
});
rank();
route();
window.__run = () => run; // lets a test see the current question
}
