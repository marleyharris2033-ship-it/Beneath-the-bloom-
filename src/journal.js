// ---------- the field journal (rebuilt 4 Dec 2026 to the mobile mock-up and the Mobile-First Menu spec) ----------
// One book that fills the screen: a header, an optional summary, section tabs, one scrolling content area, an action bar,
// and the five sections along the bottom. Details open as bottom sheets. In landscape the summary and tabs move to a left column.
// The bag keeps its own satchel (openBag); nothing here touches it.
const JSEC = [['idx', 'Journal', 'journal'], ['bag', 'Inventory', 'bag'], ['map', 'Map', 'map']];   // along the bottom of the book (the menu brief, 9 Dec 2026)
let J = null;
const jrOpen = () => $('jr').classList.contains('show');
const jMotion = () => !(opts.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches);
const jClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SVGI = (() => { const w = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; return {
  x: w('<path d="M6 6l12 12M18 6 6 18"/>'), back: w('<path d="m15 5-7 7 7 7"/>'), chev: w('<path d="m9 5 7 7-7 7"/>'), up: w('<path d="m6 15 6-6 6 6"/>'), down: w('<path d="m6 9 6 6 6-6"/>'),
  search: w('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'), filter: w('<path d="M3 5h18l-7 8v6l-4 2v-8z"/>'), lock: w('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'),
  plus: w('<path d="M12 5v14M5 12h14"/>'), minus: w('<path d="M5 12h14"/>'), target: w('<circle cx="12" cy="12" r="6"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'), reset: w('<path d="M4 12a8 8 0 1 0 2.3-5.7L4 9M4 4v5h5"/>'),
  save: w('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'), cloud: w('<path d="M7 18a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.3A4 4 0 0 1 17 18"/><path d="M12 19v-7m-3 3 3-3 3 3"/>'),
  restore: w('<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>'), book: w('<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/>'),
  slots: w('<path d="m12 3 9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>'), trash: w('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'), home: w('<path d="M3 11 12 4l9 7M5 10v10h14V10"/>'),
  frame: w('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'), keys: w('<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h1M10 10h1M14 10h1M18 10h0M7 14h10"/>'), info: w('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  heart: w('<path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/>'), star: w('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
  // faded silhouettes for empty equipment slots
  helm: w('<path d="M4 15v-3a8 8 0 0 1 16 0v3M2 15h20v4H2z"/>'), chest: w('<path d="m8 3-5 4 3 5 2-1.5V21h8V10.5l2 1.5 3-5-5-4a4 4 0 0 1-8 0z"/>'), legs: w('<path d="M6 3h12l1 18h-5l-2-10-2 10H5z"/>'),
  boot: w('<path d="M7 3h7v10l6 3v5H4v-6l3-2z"/>'), sword: w('<path d="m14 4 6-1-1 6-9 9-5-5zM6 13l5 5M4 20l3-3"/>'), shield: w('<path d="m12 2 8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z"/>'),
  ring: w('<circle cx="12" cy="15" r="6"/><path d="m9 6 3-3 3 3-3 3z"/>'), neck: w('<path d="M5 3c0 6 3 10 7 10s7-4 7-10"/><path d="m12 13-3 3 3 5 3-5z"/>') }; })();
// the developer's pixel glyphs (art/ui_bloomui, 9 Dec 2026) take the place of the line-drawn ones where they exist
for (const [k, n] of [['x', 'close'], ['back', 'back'], ['chev', 'next'], ['up', 'up'], ['down', 'down'], ['plus', 'plus'], ['minus', 'minus']]) if (ASSETS['bu_glyph_' + n]) SVGI[k] = `<img class="bug" src="${ASSETS['bu_glyph_' + n]}" alt="" aria-hidden="true">`;
const buIcon = (n, cls = '') => ASSETS['bu_icon_' + n] ? `<img class="bui ${cls}" src="${ASSETS['bu_icon_' + n]}" alt="">` : '';   // the pack's 32 px pictures, drawn 1:1
const jMeter = (label, val, max, cls, text) => `<div class="jm ${cls}"><span class="l">${label}</span><div class="t"><i style="width:${max ? jClamp(val / max * 100, 0, 100) : 0}%"></i></div><span class="v">${text != null ? text : `${val}/${max}`}</span></div>`;
const jTog = (a, on, extra = '') => `<button class="jtog${on ? ' on' : ''}" data-a="${a}" ${extra} role="switch" aria-checked="${!!on}"><i></i></button>`;
// weapon mastery (9 Dec 2026, the developer: a perk every 5 levels, "displayed better than this"): a card per family with its level, the
// damage it adds, a bar to the next level and a track of the ten perks; tapping it opens every perk and what it teaches.
const mastIcon = k => { const id = Object.keys(WEAPONS).find(i => !FOUND[i] && wKind(i) === k); return id && ASSETS[itemIcon(id)] ? `<img src="${ASSETS[itemIcon(id)]}" alt="">` : jIcon('act_attack'); };
const mastNext = L => MAST_STEPS.find(l => l > L);
function mastCard(k) { const M = mastInfo(k), L = M.lv, nx = mastNext(L), P = nx && MAST_PERK[nx], got = MAST_STEPS.filter(l => l <= L).length;
  const taught = mastFamOf(k).filter(learned).map(m => MAST_NAME[m].toLowerCase());
  return `<button class="jmast" data-a="mperks" data-k="${k}" aria-label="${MAST_NAME[k]} mastery, level ${L}"><span class="mi">${mastIcon(k)}</span><span class="mb">
    <span class="mh"><b>${MAST_NAME[k]}</b><span class="mlv">Lv ${L}</span><span class="mdm">+${L + mastFx(k, 'dmg')}% damage</span></span>
    ${taught.length ? `<small class="mfam">Also counts for ${taught.join(', ')}</small>` : ''}
    <span class="mbar"><i style="width:${M.need ? Math.round(M.xp / M.need * 100) : 100}%"></i></span><small>${M.need ? `${M.xp}/${M.need} hits to level ${L + 1}` : 'Mastered'}</small>
    <span class="mtrack" aria-hidden="true">${MAST_STEPS.map(l => `<i class="${l <= L ? 'on' : l === nx ? 'nx' : ''}">${l}</i>`).join('')}</span>
    <small class="mnext">${P ? `Next at ${nx}: <b>${P.name}</b>, ${P.t}` : 'Every perk earned'} · ${got}/${MAST_STEPS.length} perks</small></span></button>`; }
function mastSheet(k) { const M = mastInfo(k), L = M.lv, nx = mastNext(L);
  const teach = {}; for (const [l, nk] of MAST_LEARN[k] || []) (teach[l] = teach[l] || []).push(KIND_NAME(nk)); if (GEAR_EL.Ember.w[k]) (teach[25] = teach[25] || []).push(KIND_NAME('el_' + k));
  const rows = MAST_STEPS.map(l => { const P = MAST_PERK[l], on = l <= L;
    return `<div class="jperk${on ? ' on' : l === nx ? ' nx' : ''}"><span class="pl">${l}</span><span class="pt"><b>${P.name}</b><small>${P.t[0].toUpperCase() + P.t.slice(1)}${teach[l] ? ` · teaches Bram ${teach[l].join(' and ')}` : ''}</small></span>${on ? '<span class="jtick">✓</span>' : l === nx ? `<small class="pn">${MAST_NEED_TO(k, l)} hits to go</small>` : ''}</div>`; }).join('');
  jSheet(`${MAST_NAME[k]} mastery`, `<div class="jinfo"><span class="ji big jmi">${mastIcon(k)}</span><div><p class="jp"><b>Level ${L}</b> of ${MAST_MAX} · +${L + mastFx(k, 'dmg')}% damage with this kind of weapon${mastFamOf(k).some(learned) ? ' and the ones it taught' : ''}.</p>
    <p class="jp dim">${M.need ? `${M.xp}/${M.need} hits to level ${L + 1}.` : 'Fully mastered.'} Each level adds 1% damage; every 5 levels brings a perk, and perks stack.</p></div></div><div class="jperks">${rows}</div>`, '', { re: () => mastSheet(k) }); }
const MAST_NEED_TO = (k, l) => { const M = mastInfo(k); let n = M.need - M.xp; for (let i = M.lv + 1; i < l; i++) n += MAST_NEED(i); return n; };
const jRow = (ic, title, sub, ctl, extra = '') => `<div class="jrow" ${extra}>${ic ? `<span class="ji">${ic}</span>` : ''}<span class="jt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${ctl || ''}</div>`;
const jIcon = (n, unit) => bl(n, unit || (/^(ic_|leaf|flower)/.test(n) ? '3px' : /^nav_/.test(n) ? '2px' : '1px'));
const elBadge = t => BL['el_' + String(t).toLowerCase()] ? 'el_' + String(t).toLowerCase() : 'el_wild';
const RAR = { '': 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legend: 'Legendary' };
const tierOf = id => RELICS[id] ? 'Guardian relic' : /iron/.test(id) ? 'Iron' : /copper/.test(id) ? 'Copper' : /crystal|ember/.test(id) ? 'Crystal' : /stone/.test(id) ? 'Stone' : /leather|wool/.test(id) ? 'Leather' : /bark|wood|oak|club/.test(id) ? 'Wood' : /fiber|straw|flower/.test(id) ? 'Plant fiber' : /gold/.test(id) ? 'Gold' : 'Basic';
// screen shake can be switched off in Display settings
{ const C = Phaser.Cameras.Scene2D.Camera.prototype, sh = C.shake; C.shake = function (...a) { return opts.noShake || calmBloom() ? this : sh.apply(this, a); }; }

// ---- the shell ----
// The journal's index and history (the menu brief, 9 Dec 2026). The book opens on an index (Character, Bloombeasts, Town, Recipes,
// Quests, Rootgate) with an "In focus" row; Journal, Inventory and Map run along the bottom; Settings sits in the header beside Close.
// Every move inside the book is kept on a history stack (J.hist): the page, its state (sub-tab, creature id, search, filters) and how
// far it was scrolled, so Back (or Escape) puts you exactly where you were. A top sheet closes first; Back on the page you opened
// the book on returns you to the game. Going to the page you are already on adds nothing.
function openJournal(tab = 'idx', o = {}) {
  if (!window._smithNext) window._smith = 0; window._smithNext = 0;   /* the smithy's recipes show only when the journal is opened at Bram's */
  if (tab === 'bag') return openBag();
  if (!JP[tab]) tab = 'idx';
  if (jrOpen()) return J && J.go(tab, o);
  if (modalOpen() && !o.fromBag) return; sfx('open'); monIds();
  const jr = $('jr'); jr.innerHTML = '<div id="jb"></div>'; const bk = $('jb');
  J = { tab, hist: [], btn: o.btn || (tab === 'map' ? 'bMap' : tab === 'craft' ? 'bCraft' : 'bJournal'), st: { idx: {}, types: {}, you: { t: 'eq', pend: {} }, mon: { t: 'grow', f: 'all', pend: {}, view: null }, town: { sel: null }, craft: { cat: craftTab || 0, q: '', only: false, pick: -1, n: 1 }, quest: { sel: null }, gate: {}, map: { z: null }, set: { t: 'game' } } };
  jSet(tab, o); if (o.back) J.after = o.back;
  const lay = () => { J.tall = innerWidth < innerHeight * 1.05; bk.classList.toggle('tall', J.tall); bk.classList.toggle('wide', !J.tall); };
  J.draw = (how, keepTop) => {   // how: 'tab' (fade the content), 'sec' / 'back' (page turn), 'content' (just the content), or nothing; keepTop: a scroll position to restore
    const s = J.st[J.tab], P = JP[J.tab].render(s), old = bk.querySelector('.jcontent');
    const after = P.after || JP[J.tab].after;
    if (how === 'content' && old) { const t0 = old.scrollTop; old.innerHTML = P.main; old.scrollTop = t0; if (after) after(s); return; }
    const top = keepTop != null ? keepTop : old && !how ? old.scrollTop : 0;
    const tabs = P.tabs && P.tabs.length ? `<div class="jtabs${P.chips ? ' chips' : ''}" role="tablist">${P.tabs.map(([k, l, ic]) => `<button class="${k === P.tab ? 'on' : ''}" data-a="tab" data-t="${k}" role="tab" aria-selected="${k === P.tab}">${ic || ''}<span>${l}</span></button>`).join('')}</div>` : '';
    const nav = JSEC.map(([k, l, ic]) => { const on = k === 'idx' ? J.tab !== 'map' : k === J.tab;
      return `<button class="${on ? 'on' : ''}${k === 'idx' && jDot() ? ' dot' : ''}" data-a="sec" data-s="${k}" ${on ? 'aria-current="page"' : ''}>${buIcon(ic) || jIcon('nav_' + ic + (on ? '_sel' : ''), '2px')}<span>${l}</span></button>`; }).join('');
    bk.innerHTML = `<div class="jpaper${P.cls ? ' ' + P.cls : ''}${P.sum ? '' : ' nosum'}${tabs ? '' : ' notabs'}${P.sum && tabs && !P.chips ? ' tr' : ''}">
      <header class="jhead">${J.hist.length ? `<button class="jback" data-a="back" aria-label="Back">${SVGI.back}</button>` : `<span class="jleaf">${jIcon('leaf_a', '2px')}</span>`}<h1>${P.title}</h1><small>${P.sub || 'Field journal'}</small>${J.tab === 'set' ? '' : `<button class="jset" data-a="sec" data-s="set" aria-label="Settings">${jIcon('nav_settings', '2px')}</button>`}<button class="jx" data-a="close" aria-label="Close journal">${SVGI.x}</button></header>
      ${P.sum ? `<section class="jsum">${P.sum}</section>` : ''}${tabs}
      <section class="jcontent" aria-label="${P.title.replace(/<[^>]+>/g, '')}">${P.main}</section>
      ${P.foot ? `<div class="jfoot">${P.foot}</div>` : ''}
      <nav class="jnav" aria-label="Journal">${nav}</nav></div>`;
    const c = bk.querySelector('.jcontent'); if (c && top) c.scrollTop = top; if (c) { J.sr = [c.scrollTop, c.scrollHeight - c.clientHeight]; c.onscroll = () => { J.sr = [c.scrollTop, c.scrollHeight - c.clientHeight]; }; }   /* how far down, kept for a turn of the screen */
    const t = bk.querySelector('.jtabs .on'); if (t && t.parentElement.classList.contains('chips')) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (after) after(s);
    if (!jMotion() || !c) return;
    if (how === 'tab') c.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 130, easing: 'ease-out' });
    if (how === 'sec' || how === 'back' || how === 'in') { const d = how === 'back' ? -1 : J.dir || 1;
      for (const el of bk.querySelectorAll('.jsum,.jtabs,.jcontent,.jfoot,.jhead h1')) el.animate([{ opacity: 0, transform: `translateX(${18 * d}px) rotateY(${6 * d}deg)` }, { opacity: 1, transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.2,.8,.3,1)' }); } };
  // where you are now, so Back can put you here again
  J.snap = () => { const c = bk.querySelector('.jcontent'); return { tab: J.tab, st: jClone(J.st[J.tab]), top: c ? c.scrollTop : 0 }; };
  J.push = () => { J.hist.push(J.snap()); if (J.hist.length > 40) J.hist.shift(); };
  J.locked = () => { const lk = bk.querySelector('.jsbg.lock:not(.going) .jsheet'); if (lk && jMotion()) lk.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 220 }); return !!lk; };   /* a confirmation that deletes something must be answered first */
  J.go = (t, o = {}) => { if (t === 'close') return J.close(); if (J.locked()) return; if (t === 'bag') return J.close(openBag); if (!JP[t] || J.closing) return;
    if (t === J.tab && !jWants(t, o)) return;   /* tapping where you already are adds no history */
    J.push(); J.tab = t; jSet(t, o); jSheetClose(true); J.dir = 1; sfx('page'); J.draw('sec'); };
  J.into = f => { J.push(); f(J.st[J.tab]); jSheetClose(true); J.dir = 1; J.draw('sec'); };   // a step deeper on the same page (a creature, a skill tree)
  J.back = () => { if (J.closing) return; const bg = bk.querySelector('.jsbg:not(.going)'); if (bg) { if (J.sheet && J.sheet.lock) return; return jSheetClose(); }
    const h = J.hist.pop(); if (!h) return J.close();
    J.tab = h.tab; J.st[h.tab] = h.st; J.dir = -1; sfx('page'); J.draw('back', h.top); };
  J.close = (then, force) => { if (J.closing) return;
    if (!force && J.locked()) return;
    J.closing = true; sfx('close'); removeEventListener('resize', J.rs); removeEventListener('keydown', J.key, true); const d = J.delta(); jr.classList.remove('dim');
    const after = J.after; const done = () => { jr.classList.remove('show'); jr.innerHTML = ''; J = null; ui(); if (typeof then !== 'function' && typeof after === 'function') setTimeout(after, 0); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (typeof then === 'function') then(); };
    if (!jMotion()) return done();
    const an = bk.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${d[0]}px),calc(-50% + ${d[1]}px)) scale(.08)`, opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    let once = 0; const fin = () => { if (!once++) done(); }; an.onfinish = fin; setTimeout(fin, 400); };   /* the animation's own end; the timer only in case it never comes */
  J.delta = () => { const b = ($(J.btn) || $('bJournal')).getBoundingClientRect(); return [b.left + b.width / 2 - innerWidth / 2, b.top + b.height / 2 - innerHeight / 2]; };
  J.rs = () => { const was = J.tall; lay(); if (was !== J.tall) { const r = J.sr && J.sr[1] > 0 ? J.sr[0] / J.sr[1] : 0, sh = J.sheet && bk.querySelector('.jsbg:not(.going)') ? J.sheetRe : null; jSheetClose(true); J.draw(null, 0); const c = bk.querySelector('.jcontent'); if (c && r) { c.scrollTop = Math.round(r * (c.scrollHeight - c.clientHeight)); J.sr = [c.scrollTop, c.scrollHeight - c.clientHeight]; } if (sh) sh(); }   /* the same place in the list after turning the screen, and the same sheet open */ else { const P = JP[J.tab]; if (P.resize) P.resize(J.st[J.tab]); } };
  addEventListener('resize', J.rs);
  // Escape = Back; Tab closes the book (it opens it too, from the game)
  J.key = e => { if (!J || J.closing) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (document.activeElement && document.activeElement.matches('input') && document.activeElement.value) { document.activeElement.value = ''; document.activeElement.dispatchEvent(new Event('input', { bubbles: true })); return; } return J.back(); }
    if (e.key === 'Tab' && !(document.activeElement && document.activeElement.matches('input,textarea,select'))) { e.preventDefault(); e.stopPropagation(); if (!bk.querySelector('.jsbg.lock')) J.close(); } };
  addEventListener('keydown', J.key, true);
  bk.onclick = e => { if (!J || J.closing) return; if (J.moved) { J.moved = false; return; } const el = e.target.closest('[data-a]'); if (!el || !bk.contains(el) || el.disabled) return; const a = el.dataset.a, s = J.st[J.tab];
    if (JONCE.test(a)) { const k = a + '|' + (el.dataset.k || el.dataset.i || ''), now = performance.now(); if (J.last && J.last[0] === k && now - J.last[1] < 450) return; J.last = [k, now]; }   /* a double tap never pays twice */
    if (a === 'close') return J.close(); if (a === 'sec') { if (el.dataset.s === 'mon') return J.close(openParty); if (el.dataset.s === 'lvl') return J.go('mon', { id: S.mon.id }); return J.go(el.dataset.s, el.dataset.o ? JSON.parse(el.dataset.o) : {}); } if (a === 'sheetx') return jSheetClose();
    if (a === 'back') return J.back();
    if (a === 'tab') { JP[J.tab].tab(s, el.dataset.t); return J.draw('tab'); }
    if (JP[J.tab].act) JP[J.tab].act(a, el, s); };
  bk.oninput = e => { const el = e.target.closest('[data-in]'); if (el && JP[J.tab].input) JP[J.tab].input(el.dataset.in, el, J.st[J.tab]); };
  jr.onpointerdown = e => { if (J && e.target === jr) J.close(); };
  jr.classList.add('show'); lay(); J.draw(); requestAnimationFrame(() => jr.classList.add('dim'));   // shown first, so pages can measure themselves
  if (jMotion()) { const d = J.delta(); bk.animate([{ transform: `translate(calc(-50% + ${d[0]}px),calc(-50% + ${d[1]}px)) scale(.08)`, opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,1.15,.4,1)' }); }
  { const f = bk.querySelector('.jx'); if (f && matchMedia('(pointer:fine)').matches) f.focus({ preventScroll: true }); }
  window._closeJ = then => J && J.close(then);
}
// actions that change the save: a second tap within a moment of the first is ignored
const JONCE = /^(make|cfm|mok|aok|kok|tswap|thome|tjoin|depart|pin|unpin|dexclaim|equip|uneq|unequip|skbuy|sklearn|buy|sell)$/;
const jClone = o => JSON.parse(JSON.stringify(o || {}, (k, v) => typeof v === 'function' || k === '_k' ? undefined : v));
// what a link into a page asks for: a sub-tab (t), one creature (id), one quest or villager (sel), a recipe category (cat)
function jSet(t, o) { const s = J.st[t]; if (!s || !o) return;
  if (o.t) { s.t = o.t; s.view = null; }
  if (o.id != null) { s.view = 'prof'; s.id = o.id; if (!o.t) s.t = 'grow'; }
  if (o.sel !== undefined) s.sel = o.sel;
  if (o.cat != null) s.cat = o.cat; }
const jWants = (t, o) => !!o && (o.t != null || o.id != null || o.sel !== undefined || o.cat != null);
// the gold dot on the Journal button at the bottom: points to spend or a collection reward waiting
const jDot = () => (S.hero.pts || 0) > 0 || (S.mon.pts || 0) > 0 || dexDue() || (typeof skFree === 'function' && skFree() > 0);
// every Bloombeast keeps its own id (S.mon.id and S.monSeq are save fields monNew already writes; the first partner gets one here)
function monIds() { for (const c of monAll()) if (c && !c.id) { S.monSeq = (S.monSeq || 1) + 1; c.id = S.monSeq; } }
const monById = id => monAll().find(c => c && c.id === id) || null;
// ---- the bottom sheet: slides up over the journal; tap outside, swipe the handle down or × to close (not for confirmations that delete things) ----
function jSheet(title, body, foot = '', o = {}) {
  const bk = $('jb'); if (!bk) return; let bg = bk.querySelector('.jsbg'); const fresh = !bg;
  if (fresh) { bg = document.createElement('div'); bg.className = 'jsbg'; bk.appendChild(bg); }
  bg.classList.toggle('lock', !!o.lock);
  const keep = !fresh && bg.querySelector('.jsbody') ? bg.querySelector('.jsbody').scrollTop : 0;
  bg.innerHTML = `<div class="jsheet${o.cls ? ' ' + o.cls : ''}" role="dialog" aria-modal="true" aria-label="${title.replace(/<[^>]+>/g, '')}"><div class="jsgrab" aria-hidden="true"><i></i></div>
    <header><h2>${title}</h2>${o.lock ? '' : `<button class="jx" data-a="sheetx" aria-label="Close">${SVGI.x}</button>`}</header><div class="jsbody">${body}</div>${foot ? `<div class="jsfoot">${foot}</div>` : ''}</div>`;
  const sh = bg.firstChild; if (keep) sh.querySelector('.jsbody').scrollTop = keep;
  J.sheet = o; J.sheetRe = o.re || null;   /* re: how to draw this sheet again (after the screen turns) */
  if (fresh && jMotion()) { bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); sh.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
  bg.onpointerdown = e => { if (e.target === bg && !o.lock) jSheetClose(); };
  const g = sh.querySelector('.jsgrab'); let y0 = null;
  g.onpointerdown = e => { if (o.lock) return; y0 = e.clientY; g.setPointerCapture(e.pointerId); };
  g.onpointermove = e => { if (y0 != null) sh.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; };
  g.onpointerup = g.onpointercancel = e => { if (y0 == null) return; const d = e.clientY - y0; y0 = null; if (d > 70) jSheetClose(); else sh.style.transform = ''; };
}
function jSheetClose(now) { const bk = $('jb'), bg = bk && bk.querySelector('.jsbg'); if (!bg) return; if (J) J.sheet = null; bg.classList.add('going');
  if (now || !jMotion()) return bg.remove();
  bg.firstChild.animate([{ transform: getComputedStyle(bg.firstChild).transform === 'none' ? 'none' : getComputedStyle(bg.firstChild).transform }, { transform: 'translateY(100%)' }], { duration: 190, easing: 'ease-in', fill: 'forwards' });
  bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190, fill: 'forwards' }).onfinish = () => bg.remove(); }
// a confirmation sheet; destructive ones can only be closed with their buttons
function jConfirm(title, text, yes, onYes, o = {}) {
  jSheet(title, `<p class="jp">${text}</p>`, `<button class="jbtn" data-a="sheetx">${o.no || 'Cancel'}</button><button class="jbtn ${o.danger ? 'danger' : 'go'}" data-a="cfm">${yes}</button>`, { lock: !!o.danger });
  J.confirm = onYes;
}
// drag to pan, pinch or wheel to zoom; st holds the world point at the centre (x, y) and the zoom (z)
function jPanZoom(vp, st, apply, lim) {
  const pts = new Map(); let base = null, cap = false;
  const snap = () => { const P = [...pts.values()], c = P.length > 1 ? [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2] : P[0]; return { c, d: P.length > 1 ? Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]) : 0, x: st.x, y: st.y, z: st.z, n: P.length }; };
  vp.onpointerdown = e => { pts.set(e.pointerId, [e.clientX, e.clientY]); base = snap(); J.moved = false; cap = false; };
  vp.onpointermove = e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); const s = snap(); if (!base || s.n !== base.n) { base = s; return; }
    const dx = s.c[0] - base.c[0], dy = s.c[1] - base.c[1]; if (!J.moved && Math.hypot(dx, dy) < 6 && s.n < 2) return;
    if (!cap) { cap = true; try { vp.setPointerCapture(e.pointerId); } catch (_) {} } J.moved = true;
    st.z = s.n > 1 && base.d ? jClamp(base.z * s.d / base.d, lim[0], lim[1]) : base.z; st.x = base.x - dx / st.z; st.y = base.y - dy / st.z; apply(); };
  const up = e => { pts.delete(e.pointerId); base = pts.size ? snap() : null; };
  vp.onpointerup = vp.onpointercancel = up;
  vp.onwheel = e => { e.preventDefault(); st.z = jClamp(st.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), lim[0], lim[1]); apply(); };
}
// a + / − row for points you can spend and review before confirming
const jStatRow = (ic, name, val, pend, can, k, kind) => `<div class="jstat"><button class="jsi" data-a="sinfo" data-k="${k}" aria-label="About ${name}"><span class="ji">${ic}</span><b>${name}</b></button>
  <span class="jv">${val}${pend ? `<em>+${pend}</em>` : ''}</span>${can != null ? `<button class="jpm" data-a="${kind}dec" data-k="${k}" ${pend ? '' : 'disabled'} aria-label="Take a point from ${name}">−</button><button class="jpm go" data-a="${kind}inc" data-k="${k}" ${can ? '' : 'disabled'} aria-label="Add a point to ${name}">+</button>` : ''}</div>`;
const pendSum = p => Object.values(p).reduce((a, b) => a + b, 0);

const JP = {};
// ================= Index, Town, Quests, Rootgate (the menu brief, 9 Dec 2026) =================
const glyphImg = (k, n = 3) => `<img class="jg" src="${glyph(k)}" style="width:${11 * n}px;height:${11 * n}px" alt="">`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// a quest card's title and its next unfinished step, as plain words
const qText = h => { const d = document.createElement('div'); d.innerHTML = h || ''; const b = d.querySelector('b'), st = [...d.querySelectorAll('small')].find(x => !x.classList.contains('ok') && !x.classList.contains('qmore'));
  return { title: b ? b.textContent : '', step: st ? st.textContent.replace(/^[•✓]\s*/, '') : (d.querySelector('div') || {}).textContent || '' }; };
// "In focus": on a run, where you are (tap for the explored map); at home, the quest you pinned, or one you could take up
function jFocus() {
  if (S.run) { const R = S.run, tot = R.tut ? 3 : RW_DEPTHS, seen = (R.path || []).length;
    return `<button class="jfocus run" data-a="sec" data-s="map"><span class="ji">${buIcon('compass') || glyphImg('rw_roots')}</span><span class="jt"><i>In focus</i><b>Rootwood · room ${R.depth} of ${tot}</b><small>${plural(seen, 'room')} explored · tap for the map</small></span>${SVGI.chev}</button>`; }
  const list = questList(); if (!list.length) return '';
  const t = questTracked(list), e = t || list[0], q = qText(e.html);
  return `<button class="jfocus" data-a="sec" data-s="quest" data-o='{"sel":"${e.id}"}'><span class="ji">${buIcon('pin') || glyphImg('board')}</span><span class="jt"><i>${t ? 'In focus · pinned' : 'In focus · you could do'}</i><b>${q.title}</b><small>${q.step}</small></span>${SVGI.chev}</button>`; }
const gateOpen = () => !!S.named && !['wake', 'start', 'fight', 'weapon'].includes(S.intro);
JP.idx = {
  render() { const H = S.hero, sk = typeof skFree === 'function' ? skFree() : 0, team = S.team || [], ranch = S.ranch || [], list = questList(), t = questTracked(list);
    const homes = RESTORE_WHO.filter(id => bTier(id)).length, saved = RESTORE_WHO.filter(id => S.villagers && S.villagers[id]).length, building = RESTORE_WHO.filter(id => resRec(id) && resRec(id).state === 'construction').length;
    const ready = RECIPES.filter(r => ITEMS[r.out] && !r.smith && craftCan(r)).length;
    const ent = (k, name, icon, line, dot) => `<button class="jix" data-a="sec" data-s="${k}"><span class="ji">${icon}</span><span class="jt"><b>${name}</b><small>${line}</small></span>${dot ? '<i class="jdot" aria-label="Something new"></i>' : ''}${SVGI.chev}</button>`;
    const pts = [H.pts ? plural(H.pts, 'attribute point') : '', sk ? plural(sk, 'skill point') : ''].filter(Boolean).join(' · ');
    const rows = [
      ent('you', 'Character', jIcon('nav_character', '2px'), pts ? `${pts} to spend` : `Level ${H.lv} · equipment, attributes, skills, awards`, !!pts),
      ent('mon', 'Bloombeasts', buIcon('paw') || jIcon('nav_monsters', '2px'), !S.named ? 'Not met yet' : `${plural(1 + team.length + ranch.length, 'Bloombeast')} · ${S.mon.name} ${S.mon.job ? 'working on the farm' : 'beside you'}${S.mon.pts ? ` · ${S.mon.pts} points` : ''}`, (S.mon.pts || 0) > 0 || dexDue()),
      ent('lvl', 'Levelling', jIcon('st_power', '2px') || buIcon('paw'), !S.named ? 'Not met yet' : monAll().some(m => m.pts) ? 'Points to spend' : 'Stats, abilities, evolution and bond', monAll().some(m => m.pts)),
      ent('types', 'Type chart', jIcon(elBadge(SPECIES[monSp()] ? SPECIES[monSp()].type : 'Ember')), 'What beats what, statuses and reactions'),
      ent('town', 'Town', buIcon('farm') || jIcon('nav_settlement', '2px'), homes ? `${homes} of ${RESTORE_WHO.length} open${building ? ` · ${building} being built` : ''}` : building ? `${building} being built overnight` : saved ? `${plural(saved, 'villager')} rescued` : 'Nobody has moved in yet'),
      ent('craft', 'Recipes', buIcon('craft') || jIcon('nav_crafting', '2px'), ready ? `${ready} ready to make` : 'Search, filter and make things'),
      ent('quest', 'Quests', buIcon('pin') || glyphImg('board'), list.length ? `${list.length} under way${t ? ` · pinned: ${qText(t.html).title}` : ' · none pinned'}` : 'Nothing right now'),
      ent('gate', 'Rootgate', buIcon('rootgate') || glyphImg('gate'), S.run ? `In the Rootwood · room ${S.run.depth}` : gateOpen() ? 'The Rootwood is open' : 'Hollis wants a word first')];
    return { title: 'Field journal', sub: S.hero.name ? `${S.hero.name}'s journal` : 'Day ' + S.day, main: `${jFocus()}<div class="jidx">${rows.join('')}</div>`, cls: 'idx' }; },
  act() {},
};
// ---- Town: who lives here, what they do for you and where to find them ----
const TOWN_SVC = id => { const R = RESIDENTS[id]; return [R.service && R.service[0], R.runes ? 'Runestones' : '', ...(R.extra || []).map(e => e[0])].filter(Boolean); };
function townLine(id) { const R = RESIDENTS[id], B = TOWN_B[R.b], st = resState(id), r = resRec(id) || {}, t = bTier(id);
  if (st === 'resident') return { state: 'open', now: `${B.name} · tier ${t} of 3${r.up ? ' · being extended tonight' : ''}`, where: residentWhere(window.scene, id, B.name), open: true };
  if (st === 'construction') return { state: 'build', now: `${B.name} is being built · ready tomorrow`, where: 'At the building site on the town ground', open: false };
  if (st === 'ready') return { state: 'ready', now: `Ready to set up shop: talk to ${R.first}`, where: "At Hollis's camp, east of the valley road", open: false };
  return { state: 'help', now: `Settling in: finish ${R.first}'s first task`, where: "At Hollis's camp, east of the valley road", open: false }; }
JP.town = {
  render(st) { const ids = Object.keys(RESIDENTS).filter(id => S.villagers && S.villagers[id]), lost = Object.keys(RESIDENTS).length - ids.length;
    const card = id => { const R = RESIDENTS[id], B = TOWN_B[R.b], L = townLine(id), svc = TOWN_SVC(id);
      return `<button class="jtown${st.sel === id ? ' on' : ''}" data-a="who" data-k="${id}"><span class="ji">${(B.glyph || 'smithy') === 'smithy' && buIcon('smithy') || glyphImg(B.glyph || 'smithy')}</span><span class="jt"><b>${R.name}</b><small class="tr">${R.what[0].toUpperCase() + R.what.slice(1)}</small><small>${L.now}</small>
        <small class="${L.open ? 'ok' : 'dim'}">${L.open ? '✓ ' + svc.join(', ') : 'Services open once ' + B.name + ' stands'}</small><small class="dim">${L.where}</small></span>${SVGI.chev}</button>`; };
    const hollis = S.intro === 'done' || S.intro === 'loop' ? `<button class="jtown" data-a="who" data-k="hollis"><span class="ji">${buIcon('camp') || glyphImg('camp')}</span><span class="jt"><b>Hollis</b><small class="tr">Guide and seller</small><small class="ok">✓ Shop, animals and feed</small><small class="dim">At his camp, east of the valley road</small></span>${SVGI.chev}</button>` : '';
    const board = boardOn() ? (() => { const L = boardToday(), done = L.filter(q => q.done).length; return `<button class="jtown" data-a="sec" data-s="quest" data-o='{"sel":"board"}'><span class="ji">${glyphImg('board')}</span><span class="jt"><b>Notice board</b><small>${L.length ? `${plural(L.length, 'request')} today · ${done} delivered` : 'Nothing pinned up today'}</small><small class="dim">Where the road meets the town ground</small></span>${SVGI.chev}</button>`; })() : '';
    const main = (ids.length || hollis ? `<div class="jgrid2 town">${hollis}${ids.map(card).join('')}${board}</div>` : '<p class="jhint">Nobody has moved in yet. Rescue villagers on expeditions to bring them home.</p>')
      + (lost && ids.length ? `<p class="jhint">${plural(lost, 'more villager')} still waiting to be rescued.</p>` : '')
      + `<div class="row" style="display:flex;margin-top:8px"><button class="jbtn" data-a="sec" data-s="map" style="flex:1">Show the valley map</button></div>`;
    return { title: 'Town', sub: `${RESTORE_WHO.filter(id => bTier(id)).length} of ${RESTORE_WHO.length} homes open`, main }; },
  act(a, el, st) {
    if (a === 'who') { st.sel = el.dataset.k; return townSheet(st.sel); } },
};
function townSheet(id) {
  if (id === 'hollis') return jSheet('Hollis', `<p class="jp">Hollis keeps a camp east of the valley road and sells seeds, animals and feed. Talk to him there; he knows the valley, the Bloombeasts and the Rootgate.</p><p class="jp dim">Open every day.</p>`, `<button class="jbtn go wide" data-a="sec" data-s="map">Show on the map</button>`);
  const R = RESIDENTS[id], B = TOWN_B[R.b], L = townLine(id), t = bTier(id), fx = B_UP_FX[id] || [], r = resRec(id) || {};
  const svc = TOWN_SVC(id).map(n => `<div class="jmat ${L.open ? 'ok' : 'lack'}"><span class="mi">${L.open ? '✓' : SVGI.lock}</span><span>${n}</span><b>${L.open ? 'Open' : 'Not yet'}</b></div>`).join('');
  const tiers = fx.map((f, i) => `<div class="jabil${t > i ? '' : ' off'}"><span class="ji">${t > i ? '✓' : i + 1}</span><div><b>Tier ${i + 1}</b><small>${f}</small>${i === t && L.open && !r.up && B_UP[i + 1] ? `<small class="dim">Abel can do this: ${costText(bupCost(i + 1))}</small>` : ''}</div></div>`).join('');
  jSheet(R.name, `<p class="jp"><b>${R.what[0].toUpperCase() + R.what.slice(1)}</b> · ${L.now}</p><p class="jp dim">${L.where}.${L.open ? ` Go inside and talk to ${R.first}.` : ''}</p>
    <h3 class="jh3">What ${R.first} does for you</h3>${svc}${L.open ? `<h3 class="jh3">${B.name}</h3>${tiers}` : ''}`, `<button class="jbtn go wide" data-a="sec" data-s="map">Show on the map</button>`, { re: () => townSheet(id) }); }
// ---- Quests: everything under way, pin one for the box on your screen ----
JP.quest = {
  render(st) { const list = questList(), t = questTracked(list);
    const card = e => { const on = t && e.id === t.id;
      return `<div class="qc jq${on ? ' on' : ''}${st.sel === e.id ? ' sel' : ''}" id="jq_${e.id}">${e.main ? '<i class="qk">Main quest</i>' : '<i class="qk side">Side quest</i>'}${e.html}
        <div class="jqa">${on ? `<span class="qt">Pinned to your screen</span><button class="jbtn" data-a="unpin" data-k="${e.id}">Unpin</button>` : `<button class="jbtn go" data-a="pin" data-k="${e.id}">Pin</button>`}</div></div>`; };
    const main = list.filter(e => e.main), side = list.filter(e => !e.main);
    let html = (t ? '' : `<p class="jhint">${list.length ? 'Nothing pinned: pin a quest to keep its steps on your screen.' : 'No quests right now.'}</p>`)
      + (main.length ? `<h3 class="jh3">Main quest</h3><div class="qlog">${main.map(card).join('')}</div>` : '') + (side.length ? `<h3 class="jh3">Side quests · ${side.length}</h3><div class="qlog">${side.map(card).join('')}</div>` : '');
    if (boardOn()) { const L = boardToday();
      html += `<h3 class="jh3" id="jq_board">Notice board · today</h3>` + (L.length ? L.map(q => { const have = invCount(q.id); return `<div class="jmat ${q.done ? 'ok' : have >= q.n ? 'ok' : 'lack'}"><span class="mi"><img src="${ASSETS[itemIcon(q.id)] || ''}" alt=""></span><span>${BOARD_WHO(q.who)}: ${q.n} ${itemName(q.id)} · pays ${q.gold}g</span><b>${q.done ? '✓ Delivered' : `${Math.min(have, q.n)} / ${q.n}`}</b></div>`; }).join('') + '<p class="jhint">Deliver at the notice board, where the road meets the town ground. New requests go up every morning.</p>' : '<p class="jhint">Nothing pinned up today.</p>'); }
    return { title: 'Quests', sub: list.length ? `${list.length} under way` : 'Quest log', main: html, foot: `<button class="jbtn" data-a="qmin">${opts.qmin ? 'Show quest steps on screen' : 'Shrink the quest box'}</button>` }; },
  after(st) { if (!st.sel || st._at === st.sel) return; st._at = st.sel; const el = document.getElementById('jq_' + st.sel); if (el) el.scrollIntoView({ block: 'center' }); },
  act(a, el, st) { const k = el.dataset.k;
    if (a === 'pin') { if (!questList().some(e => e.id === k)) { toast('That quest is finished.', 1400); return J.draw('content'); } S.qTrack = k; st.sel = k; save(); questUi(); sfx('click'); return J.draw('content'); }
    if (a === 'unpin') { S.qTrack = '-'; save(); questUi(); sfx('click'); return J.draw('content'); }
    if (a === 'qmin') { opts.qmin = !opts.qmin; saveOpts(); $('quest').classList.toggle('min', !!opts.qmin); return J.draw(); } },
};
// ---- Rootgate: the regions, whether you're ready, and the way in (only at the tree itself) ----
const gateNear = () => { const sc = window.scene, p = sc && sc.p; return !!(sc && sc.scene && sc.scene.key === 'farm' && p && Math.abs(p.tx - ROOTGATE.door[0]) <= 2 && p.ty >= ROOTGATE.door[1] - 1 && p.ty <= ROOTGATE.door[1] + 2); };
const hasWeapon = () => S.inv.some(q => q && ITEMS[q.id] && ITEMS[q.id].weapon);
// what stops you leaving right now ('' when nothing does); asked again when you press Step through
function gateBlock() {
  if (S.run) return 'You are on an expedition now.';
  if (!gateOpen()) return 'Hollis wants a word first.';
  if (!hasWeapon()) return 'Make a weapon first (Recipes).';
  if (window.scene && scene.wasFighting) return 'Not in the middle of a fight!';
  if (!gateNear()) return 'Go to the Rootgate to step through: the great tree at the top of the valley.';
  return ''; }
const clockStr = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60; return `${(h % 12) || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
JP.gate = {
  render(st) { const R = S.run;
    if (R) { const tot = R.tut ? 3 : RW_DEPTHS, got = Object.entries(R.got || {}).filter(([, n]) => n > 0), gold = Math.max(0, S.gold - (R.gold0 || 0));
      return { title: 'Rootgate', sub: 'On an expedition', main: `<div class="jcard on"><b>The Rootwood · room ${R.depth} of ${tot}</b><small>${plural((R.path || []).length, 'room')} explored · ${plural(R.kills || 0, 'foe')} beaten · +${gold}g so far</small></div>
        <h3 class="jh3">Gathered so far</h3>${got.length ? got.map(([id, n]) => `<div class="jmat ok"><span class="mi"><img src="${ASSETS[itemIcon(id)] || ''}" alt=""></span><span>${itemName(id)}</span><b>${n}</b></div>`).join('') : '<p class="jhint">Nothing yet.</p>'}
        <p class="jhint">${R.tut ? 'The Rootgate brings you home once the prisoner is free.' : `Extraction stones stand in rooms ${RW_EXTRACT.join(' and ')}, and shrines can send you home too: you keep everything. If you're knocked out you keep half of what you gathered and half the gold.`} Rooms you haven't entered stay hidden on the map.</p>`,
        foot: `<button class="jbtn go" data-a="sec" data-s="map">Open the run map</button>` }; }
    const H = S.hero, team = S.team || [], w = S.inv.filter(q => q && WEAPONS[q.id]).map(q => q.id).sort((a, b) => (WEAPONS[b].atk || 0) - (WEAPONS[a].atk || 0))[0];
    const you = S.inv.filter(q => q && ITEMS[q.id] && ITEMS[q.id].eat).reduce((a, q) => a + q.n, 0), beast = S.inv.filter(q => q && ITEMS[q.id] && ITEMS[q.id].mfood).reduce((a, q) => a + q.n, 0), free = S.inv.filter(q => !q).length;
    const axe = S.inv.find(q => q && toolKind(q.id) === 'axe'), home = Math.min(25 * 60 + 30, Math.max(18 * 60, S.time + 4 * 60));
    const chk = (ok, txt, warn) => `<div class="jmat ${ok ? 'ok' : warn ? 'warn' : 'lack'}"><span class="mi">${ok ? '✓' : '!'}</span><span>${txt}</span></div>`;
    const ready = [
      chk(!!w, w ? `Weapon: ${itemName(w)} (attack ${WEAPONS[w].atk})` : 'No weapon: make one in Recipes first'),
      chk(H.hp >= heroMax() * .5, `Health ${Math.round(H.hp)} / ${heroMax()}${H.hp < heroMax() * .5 ? ': eat or rest first' : ''}`, true),
      chk(S.named && !S.mon.job && !S.mon.down, !S.named ? 'No partner yet' : S.mon.job ? `${S.mon.name} is working on the farm and stays home` : S.mon.down ? `${S.mon.name} has fainted: rest first` : `${S.mon.name} beside you · ${Math.round(S.mon.hp)} / ${monMax()} health`, true),
      chk(true, `Party: ${1 + team.length} of ${TEAM_MAX}${team.length ? ` (${team.map(t => t.name).join(', ')})` : ''}`),
      chk(!!(S.fed && FED[S.fed] && S.day - (S.fedDay || 0) <= 1), S.fed && FED[S.fed] && S.day - (S.fedDay || 0) <= 1 ? `Well Fed (${ITEMS[S.fed].name}): ${fedSay(S.fed)}` : 'Not Well Fed: eat a cooked meal before you go for a bonus on the run', true),
      chk(you > 0, you ? `${plural(you, 'meal')} for you${beast ? ` · ${beast} for your Bloombeast` : ''}` : 'No food: cook something to heal with', true),
      chk(!!axe && toolOk(axe.id, 'copper_axe'), axe && toolOk(axe.id, 'copper_axe') ? `${itemName(axe.id)}: cuts Ironbark` : 'Ironbark needs a copper axe or better', true),
      chk(free >= 4, `${plural(free, 'free inventory slot')}`, true)].join('');
    const block = gateBlock(), rw = cnt('chief'), dex = dexFound().length, homes = RESTORE_WHO.filter(id => bTier(id)).length;
    const first = S.intro === 'gate';   /* the first trip: only what it needs (the playthrough, 9 Dec 2026) */
    if (first) return { title: 'Rootgate', sub: gateNear() ? 'At the tree' : 'Away from the tree', main: `<div class="jcard on"><b>The Rootwood</b><small>A voice is calling from beyond the tree. The first trip is short: three rooms, and the Rootgate brings you home once the prisoner is free.</small></div>
      <h3 class="jh3">Ready?</h3>${[ready.split('</div>').slice(0, 3).join('</div>') + '</div>'].join('')}`, foot: block ? `<button class="jbtn wide" disabled>${block}</button>` : `<button class="jbtn go wide" data-a="depart">Step through</button>` };
    const main = `<h3 class="jh3">Regions</h3>
      <div class="jcard${gateOpen() ? ' on' : ' off'}"><b>The Rootwood</b><small>${RW_DEPTHS} depths, a new forest every visit. Guardian: the Bramble Chief${rw ? ` · beaten ${plural(rw, 'time')}` : ''}.</small><small>Bloombeasts found: ${dex} of ${RW_CREATURES.length}</small><small class="${gateOpen() ? 'ok' : 'dim'}">${gateOpen() ? '✓ Open' : 'Opens once Hollis has shown you the way'}</small></div>
      <div class="jcard${shOpen() ? ' on' : ' off'}"><b>The Sunken Hollows</b><small>A swamp beyond the blossom. Guardian: the Bog Mother${cnt('bog') ? ` · beaten ${plural(cnt('bog'), 'time')}` : ''}.</small><small class="${shOpen() ? 'ok' : 'dim'}">${shOpen() ? '✓ Open' : S.restored === 'done' ? 'The path is open under the blossom: talk to Hollis' : `Restore the Rootwood first: ${homes} of ${RESTORE_WHO.length} homes built`}</small>${(shOpen() || SH_PREVIEW()) && !block ? `<button class="jbtn${shOpen() ? ' go' : ''}" data-a="hollows">${shOpen() ? 'Step through to the Sunken Hollows' : 'Preview its rooms (developer)'}</button>` : ''}</div>
      ${chalCard()}
      <h3 class="jh3">Difficulty</h3>${diffHtml()}${relicCards()}
      <h3 class="jh3">Ready?</h3>${ready}<p class="jhint">${S.intro === 'gate' ? 'Your first trip is short: find the voice.' : `The valley's clock stands still while you're away, but a trip takes your day: you'll be home about ${clockStr(home)}.`}</p>`;
    return { title: 'Rootgate', sub: gateNear() ? 'At the tree' : 'Away from the tree', main, foot: block ? `<button class="jbtn wide" disabled>${block}</button>` : `<button class="jbtn go wide" data-a="depart">Step through</button>` }; },
  act(a, el) { if (a === 'relic') { relicClaim(el.dataset.k); return J.draw('content'); }
    if (a === 'diff') { if (diffOpen(el.dataset.k)) { S.diff = el.dataset.k; save(); sfx('click'); } return J.draw('content'); }
    if (a !== 'depart' && a !== 'hollows' && a !== 'chal') return; const why = gateBlock(); if (why) { toast(why, 2200); return J.draw('content'); }   /* asked again: you may have walked off or started a fight */
    J.close(() => { if (!gateBlock()) a === 'chal' ? chalStart() : rwStart(a === 'hollows' ? 'hollows' : undefined); }); },   /* 'hollows': the swamp preview (open the game with #hollows once; SH_PREVIEW) */
};

// ================= Character =================
const EQ9 = [['head', 'Helmet', 'helm'], ['body', 'Chestplate', 'chest'], ['hand', 'Shield', 'shield'], ['weapon', 'Weapon', 'sword'], null, ['legs', 'Leggings', 'legs'], ['ring1', 'Ring I', 'ring'], ['feet', 'Boots', 'boot'], ['ring2', 'Ring II', 'ring']];
const ATTR_MORE = { str: 'Each point adds 1 to melee weapon damage.', dex: 'Each point adds 1 to bow and sling damage, and makes attacks and dodges come round 2% sooner.', int: 'Each point adds 1 to staff damage.',
  vit: 'Each point adds 8 to your maximum health.', end: 'Each point adds 1 to your defence, so hits do less damage.', luck: 'Each point gives a 1% chance of one extra from anything you gather on an expedition (up to 30%).', aff: 'Each point makes your companion hit 2% harder.' };
const heldWeapon = () => { const h = held(); return h && WEAPONS[h.id] ? h.id : null; };
JP.you = {
  render(st) { const H = S.hero;
    if (st.view === 'tree') return skTreeRender(st);
    const sum = `<div class="jport">${heroPic(2)}</div><div class="jsd"><b>Level ${H.lv}</b><span class="jpill">${jIcon('st_defence')}<span>Defence ${heroDef()}</span></span>
      ${jMeter('HP', S.hero.hp, heroMax(), 'hp')}${jMeter('XP', H.xp, heroNext(), 'xp')}</div>`;
    let main = '', foot = '';
    if (st.t === 'attr') { const p = st.pend, left = H.pts - pendSum(p);
      main = `<div class="jpts">${H.pts ? `<b>${left}</b> attribute point${left === 1 ? '' : 's'} to spend` : 'No attribute points to spend. You get 3 each level.'}</div>`
        + Object.keys(HERO_STATS).map(k => jStatRow(jIcon(HSK[k]), HERO_STATS[k][0], heroStat(k), p[k] || 0, H.pts ? left > 0 : null, k, 'a')).join('');
      { const ks = Object.keys(MAST_NAME).filter(k => !MAST_FAM[k] && mastInfo(k).lv + mastInfo(k).xp > 0);   /* weapon mastery: one card per family (9 Dec 2026) */
        main += `<h3 class="jh3">Weapon mastery</h3>` + (ks.length ? `<div class="jmasts">${ks.map(mastCard).join('')}</div><p class="jp dim" style="font-size:12px">Tap a weapon to see every perk. A perk comes every 5 levels and they all stack.</p>`
          : `<p class="jp dim" style="font-size:12px">Land blows with a weapon to master its kind: each level adds 1% damage, every 5 levels brings a perk, and some teach Bram new weapons.</p>`); }
      if (pendSum(p)) foot = `<button class="jbtn" data-a="aundo">Undo</button><button class="jbtn go" data-a="aok">Confirm +${pendSum(p)}</button>`; }
    if (st.t === 'eq') { const hw = heldWeapon();
      main = `<div class="jdoll">${EQ9.map(e => { if (!e) return `<div class="jme">${heroPic(3)}</div>`; const [sl, nm, sil] = e, id = sl === 'weapon' ? hw : S.equip[sl], r = id ? rarity(id) : '';
          return `<button class="jslot ${r}" data-a="eq" data-s="${sl}" aria-label="${nm}${id ? ': ' + itemName(id) : ', empty'}">${id ? `<img src="${ASSETS[itemIcon(id)]}" alt="">` : `<span class="sil">${SVGI[sil]}</span>`}<small>${nm}</small></button>`; }).join('')}</div>
        <button class="jslot wide ${S.equip.charm ? rarity(S.equip.charm) : ''}" data-a="eq" data-s="charm">${S.equip.charm ? `<img src="${ASSETS[itemIcon(S.equip.charm)]}" alt="">` : `<span class="sil">${SVGI.neck}</span>`}<small>Necklace${S.equip.charm ? ': ' + itemName(S.equip.charm) : ''}</small></button>
        <p class="jhint">Tap a slot to see what you can put there. Defence from gear: ${eqBonus('def')}.</p>`; }
    if (st.t === 'skills') { const free = skFree(), K = skS();
      main = `<div class="jpts">${free ? `<b>${free}</b> skill point${free === 1 ? '' : 's'} to spend` : 'No skill points to spend.'} <small>One every second level, two for each guardian's first defeat.</small></div>
        <div class="jgrid2">${Object.entries(SK_TREES).map(([t, D]) => { const sp = skSpent(t); return `<button class="jtree" data-a="tree" data-t="${t}" style="--c:${D.col}"><span class="emb">${jIcon(D.icon, D.icon.startsWith('ic_') ? '3px' : D.icon.startsWith('nav_') ? '2px' : '1px')}</span><b>${D.name}</b><small>${sp} / 35 points</small><span class="prog"><i style="width:${sp / 35 * 100}%"></i></span></button>`; }).join('')}</div>
        <div class="jgrid2"><button class="jtree flat" data-a="ults"><span class="emb">${jIcon('act_special')}</span><b>Ultimates</b><small>${K.ults.filter(Boolean).length} of 2 carried</small></button>
        <button class="jtree flat" data-a="mastery"><span class="emb">${jIcon('act_attack')}</span><b>Weapon mastery</b><small>${Object.keys(MAST_NAME).filter(k => !MAST_FAM[k] && mastInfo(k).lv + mastInfo(k).xp > 0).length} kinds practised</small></button></div>`; }
    if (st.t === 'ach') { const A = S.ach || {}, n = ACH.filter(a => A[a[0]]).length;   /* achievements (8 Dec 2026) */
      main = `<div class="jpts"><b>${n}</b> of ${ACH.length} achievements</div>` + ACH.map(([id, name, text, , prize]) => { const got = !!A[id];
        const ic = prize ? `<img src="${ASSETS[itemIcon(prize)]}" alt="" style="width:32px;height:32px;image-rendering:pixelated${got ? '' : ';filter:grayscale(1) brightness(.6)'}">` : `<span style="font-size:22px;${got ? 'color:#c9a227' : 'opacity:.35'}">${got ? '★' : '☆'}</span>`;
        const sub = text + (prize ? ` <i>Prize: ${itemName(prize)}${A[id + '_p'] ? ' (waiting for room in your inventory)' : ''}</i>` : '') + (got ? ` · Day ${A[id]}` : '');
        return jRow(ic, got ? name : `<span style="opacity:.7">${name}</span>`, sub, got ? '<span class="jtick">✓</span>' : ''); }).join(''); }
    return { title: 'Character', sum, tabs: [['eq', 'Equipment'], ['attr', 'Attributes'], ['skills', 'Skills'], ['ach', 'Awards']]   /* Equipment first and opened on (8 Dec 2026, the developer's ask) */, tab: st.t, main, foot }; },
  tab(st, t) { st.t = t; },
  act(a, el, st) { const H = S.hero, p = st.pend, k = el.dataset.k;
    if (a === 'ainc' && H.pts - pendSum(p) > 0) { p[k] = (p[k] || 0) + 1; return J.draw(); }
    if (a === 'adec' && p[k]) { p[k]--; if (!p[k]) delete p[k]; return J.draw(); }
    if (a === 'aundo') { st.pend = {}; return J.draw(); }
    if (a === 'mastery') { st.t = 'attr'; return J.draw(); }
    if (a === 'mperks') return mastSheet(k);
    if (a === 'aok') { const n = Math.min(H.pts, pendSum(p)); if (!n) return; for (const [s, v] of Object.entries(p)) { H.st[s] = (H.st[s] || 0) + v; if (s === 'vit') H.hp += 8 * v; } H.pts -= n; st.pend = {}; save(); ui(); toast(`+${n} attribute point${n > 1 ? 's' : ''} spent`, 1200); return J.draw(); }
    if (a === 'sinfo') return jSheet(HERO_STATS[k][0], `<div class="jinfo"><span class="ji big">${jIcon(HSK[k], HSK[k].startsWith('ic_') ? '4px' : '2px')}</span><div><p class="jp">${HERO_STATS[k][1]}</p><p class="jp dim">${ATTR_MORE[k] || ''}</p><p class="jp">Now <b>${heroStat(k)}</b>${eqBonus(k === 'dex' ? 'agi' : k) ? ` (gear adds ${eqBonus(k === 'dex' ? 'agi' : k)})` : ''}.</p></div></div>`);
    if (a === 'eq') return eqSheet(el.dataset.s);
    if (a === 'equip') { const id = el.dataset.id, sl = wearSlot(id, el.dataset.s); invRemove(id, 1); if (S.equip[sl]) addItem(S.equip[sl], 1); S.equip[sl] = id; S.hero.hp = Math.min(S.hero.hp, heroMax()); save(); ui(); toast('Wearing ' + itemName(id), 1200); jSheetClose(); return J.draw(); }
    if (a === 'unequip') { const sl = el.dataset.s, id = S.equip[sl]; if (!id) return; if (!invRoom(id)) return toast('Your inventory is full!'); addItem(id, 1); S.equip[sl] = null; S.hero.hp = Math.min(S.hero.hp, heroMax()); save(); ui(); toast('Took off ' + itemName(id), 1200); jSheetClose(); return J.draw(); }
    if (a === 'hold') { const i = +el.dataset.i; if (i >= HOT) { const t = S.inv[S.sel]; S.inv[S.sel] = S.inv[i]; S.inv[i] = t; } else S.sel = i; save(); ui(); toast('Holding ' + itemName(held().id), 1200); jSheetClose(); return J.draw(); }
    if (a === 'tocraft') { const c = CRAFT_TABS.findIndex(t => t[0] === (el.dataset.k === 'arm' ? 'Armour' : 'Weapons')); if (c >= 0) J.st.craft.cat = craftTab = c; jSheetClose(true); return J.go('craft'); }
    if (a === 'tree') return J.into(s => { s.view = 'tree'; s.tree = el.dataset.t; s.node = null; s.cam = null; });
    if (a === 'ults') return ultSheet();
    if (a === 'ulteq') { const u = skS().ults, id = el.dataset.id, at = u.indexOf(id); if (at >= 0) u[at] = null; else { const f = u.indexOf(null); if (f < 0) return toast('Both slots are full. Take one off first.'); u[f] = id; } save(); skHud(); ultSheet(); return J.draw('content'); }
    // skill tree screen
    if (a === 'node') { st.node = el.dataset.id; J.draw('content'); return nodeSheet(st); }
    if (a === 'learn') { if (skBuy(el.dataset.id)) { if (SKILLS[el.dataset.id].type === 'ultimate') skHud(); toast(SKILLS[el.dataset.id].name + ' learned', 1200); } J.draw(); return nodeSheet(st); }
    if (a === 'treset') { const t = st.tree, fee = skResetFee(t); if (!fee) return; return jConfirm(`Reset ${SK_TREES[t].name}?`, `Every point in ${SK_TREES[t].name} comes back to you. It costs <b>${fee}g</b> (you have ${S.gold.toLocaleString()}g).`, 'Reset', () => { skReset(t); J.draw(); }, { danger: true }); }
    if (a === 'cfm') { const f = J.confirm; J.confirm = null; jSheetClose(); if (f) f(); } },
};
function eqSheet(sl) {
  const e = EQ9.find(x => x && x[0] === sl) || ['charm', 'Necklace', 'neck'], nm = e[1];
  if (sl === 'weapon') { const hw = heldWeapon(), cur = hw ? WEAPONS[hw] : null, own = [];
    S.inv.forEach((s, i) => { if (s && WEAPONS[s.id] && !own.some(o => o.id === s.id)) own.push({ id: s.id, i }); });
    const body = `${hw ? `<div class="jcur"><img src="${ASSETS[itemIcon(hw)]}" alt=""><div><b>${itemName(hw)}</b><small>In your hand · ${RAR[rarity(hw) || '']} · ${tierOf(hw)} · Attack ${gupAtk(hw)} · ${cur.kind}</small></div></div>` : '<p class="jp dim">Nothing in your hand. Weapons are held from your hotbar.</p>'}
      ${own.filter(o => o.id !== hw).map(o => { const W = WEAPONS[o.id], d = +(cur ? gupAtk(o.id) - gupAtk(hw) : gupAtk(o.id)).toFixed(1); return `<div class="jpick"><img src="${ASSETS[itemIcon(o.id)]}" alt=""><div><b>${itemName(o.id)}</b><small>${RAR[rarity(o.id) || '']} · ${tierOf(o.id)} · ${W.kind} · Attack ${gupAtk(o.id)} <span class="${d > 0 ? 'ok' : d < 0 ? 'lack' : ''}">${d > 0 ? '+' + d : d < 0 ? d : '='}</span></small></div><button class="jbtn go sm" data-a="hold" data-i="${o.i}">Hold</button></div>`; }).join('') || (hw ? '' : '<p class="jp">You have no weapons yet.</p>')}`;
    return jSheet('Weapon', body, `<button class="jbtn" data-a="tocraft">Make weapons</button>`); }
  const id = S.equip[sl], cur = id ? ARMOUR[id] : null, cand = [...new Set(S.inv.filter(s => s && ITEMS[s.id].armour === (sl === 'ring1' || sl === 'ring2' ? 'ring' : sl)).map(s => s.id))];
  const bonus = A => Object.entries(A).filter(([k, v]) => ['vit', 'agi', 'str', 'luck'].includes(k) && v).map(([k, v]) => `+${v} ${k === 'agi' ? 'Dexterity' : HERO_STATS[k] ? HERO_STATS[k][0] : k}`).join(', ');
  const body = `${cur ? `<div class="jcur"><img src="${ASSETS[itemIcon(id)]}" alt=""><div><b>${itemName(id)}</b><small>Wearing · ${RAR[rarity(id) || '']} · ${tierOf(id)} · Defence ${cur.def + gupDef(id)}${bonus(cur) ? ' · ' + bonus(cur) : ''}${RELICS[id] ? ' · '+cur.desc : ''}</small></div><button class="jbtn sm" data-a="unequip" data-s="${sl}">Take off</button></div>` : ''}
    ${cand.map(c => { const A = ARMOUR[c], d = A.def + gupDef(c) - (cur ? cur.def + gupDef(id) : 0); return `<div class="jpick"><img src="${ASSETS[itemIcon(c)]}" alt=""><div><b>${itemName(c)}</b><small>${RAR[rarity(c) || '']} · ${tierOf(c)} · Defence ${A.def + gupDef(c)} <span class="${d > 0 ? 'ok' : d < 0 ? 'lack' : ''}">${d > 0 ? '+' + d : d < 0 ? d : '='}</span>${bonus(A) ? ' · ' + bonus(A) : ''}${RELICS[c] ? ' · '+A.desc : ''}</small></div><button class="jbtn go sm" data-a="equip" data-id="${c}" data-s="${sl}">Wear</button></div>`; }).join('')}
    ${!cur && !cand.length ? `<p class="jp dim">${sl === 'ring1' || sl === 'ring2' ? "You don't have a ring to put on. You can make a Leaf Ring in Crafting." : "You don't have anything for this slot."}</p>` : ''}`;
  jSheet(nm, body, `<button class="jbtn" data-a="tocraft" data-k="arm">Make armour</button>`);
}
function ultSheet() { const K = skS(), got = Object.values(SKILLS).filter(n => n.type === 'ultimate' && skRank(n.id));
  jSheet('Ultimates', `<p class="jp dim">Carry up to two. Their buttons appear above the attack button.</p>${got.map(n => `<div class="jpick"><span class="ji">${jIcon(SK_TREES[n.tree].icon, SK_TREES[n.tree].icon.startsWith('ic_') ? '3px' : SK_TREES[n.tree].icon.startsWith('nav_') ? '2px' : '1px')}</span><div><b>${n.name}</b><small>${n.desc}</small></div><button class="jbtn sm ${K.ults.includes(n.id) ? '' : 'go'}" data-a="ulteq" data-id="${n.id}">${K.ults.includes(n.id) ? 'Take off' : 'Carry'}</button></div>`).join('') || '<p class="jp">You haven\'t learned an ultimate yet. Each tree ends in one.</p>'}`); }
// the skill tree screen: zoom and pan, tap a skill for its details
function skTreeRender(st) { const t = st.tree, D = SK_TREES[t], nodes = Object.values(SKILLS).filter(n => n.tree === t), ROW = 66, WW = 320, HH = ROW * 6 + 30;
  const pos = n => [(n.x + .5) / 4 * WW, (n.tier - 1) * ROW + 30];
  const lines = nodes.flatMap(n => [...n.par, ...(n.any || []), ...(n.need || [])].map(pid => { const a = pos(SKILLS[pid]), b = pos(n); return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${skRank(n.id) && skRank(pid) ? 'lit' : ''}"/>`; })).join('');
  const node = n => { const r = skRank(n.id), why = skWhy(n.id), p = pos(n), cls = !n.fx ? 'later' : r >= n.max ? 'max' : r ? 'got' : why && !/points|home/.test(why) ? 'lock' : 'avail';
    return `<button class="skn ${cls} ${n.type}${st.node === n.id ? ' sel' : ''}${!why ? ' can' : ''}" data-a="node" data-id="${n.id}" style="left:${p[0]}px;top:${p[1]}px;--c:${D.col}" aria-label="${n.name}">${cls === 'lock' ? `<span class="lk">${SVGI.lock}</span>` : ''}<span class="in">${jIcon(n.type === 'passive' ? D.icon : 'act_special', n.type === 'passive' && D.icon.startsWith('ic_') ? '3px' : n.type === 'passive' && D.icon.startsWith('nav_') ? '2px' : '1px')}</span>${n.max > 1 ? `<span class="pips">${Array.from({ length: n.max }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</span>` : ''}</button>`; };
  const free = skFree(), fee = skResetFee(t);
  return { title: D.name, sub: 'Skill tree', back: true, cls: 'tree',
    sum: `<div class="jsd one"><b>${free} skill point${free === 1 ? '' : 's'} to spend</b><small>${skSpent(t)} of 35 in ${D.name}${S.run ? ' · learning waits until you are home' : ''}</small></div>`,
    main: `<div class="jvp skvp"><div class="jworld" style="width:${WW}px;height:${HH}px"><svg viewBox="0 0 ${WW} ${HH}" width="${WW}" height="${HH}">${lines}</svg>${nodes.map(node).join('')}</div>
      <div class="jfloat"><button class="jicon" data-a="tz" data-z="1" aria-label="Zoom in">${SVGI.plus}</button><button class="jicon" data-a="tz" data-z="-1" aria-label="Zoom out">${SVGI.minus}</button><button class="jicon" data-a="tz" data-z="0" aria-label="Fit">${SVGI.reset}</button></div></div>`,
    foot: `<button class="jbtn" data-a="treset" ${fee && !S.run ? '' : 'disabled'}>${fee ? `Reset tree (${fee}g)` : 'Reset tree'}</button><small class="jlegend"><i class="l1"></i>Learned <i class="l2"></i>Can learn <i class="l3"></i>Locked</small>`,
    after(s) { const vp = $('jb').querySelector('.skvp'), w = vp && vp.querySelector('.jworld'); if (!w) return;
      const fit = () => Math.min(vp.clientWidth / WW, vp.clientHeight / HH) * .96; if (!s.cam) s.cam = { x: WW / 2, y: HH / 2, z: fit() };
      const apply = () => { s.cam.x = jClamp(s.cam.x, 0, WW); s.cam.y = jClamp(s.cam.y, 0, HH); w.style.transform = `translate(${vp.clientWidth / 2 - s.cam.x * s.cam.z}px,${vp.clientHeight / 2 - s.cam.y * s.cam.z}px) scale(${s.cam.z})`; };
      J.treeZoom = d => { if (!d) { s.cam = { x: WW / 2, y: HH / 2, z: fit() }; } else s.cam.z = jClamp(s.cam.z * (d > 0 ? 1.25 : .8), fit() * .8, 3); apply(); };
      apply(); jPanZoom(vp, s.cam, apply, [fit() * .8, 3]); } };
}
JP.you.resize = st => { if (st.view === 'tree' && J.treeZoom) J.treeZoom(0); };
{ const a0 = JP.you.act; JP.you.act = (a, el, st) => { if (a === 'tz') return J.treeZoom && J.treeZoom(+el.dataset.z); return a0(a, el, st); }; }
function nodeSheet(st) { const n = SKILLS[st.node]; if (!n) return; const r = skRank(n.id), why = skWhy(n.id);
  const kind = n.type === 'passive' ? `Rank ${r} of ${n.max}` : n.type === 'keystone' ? 'Keystone' : 'Ultimate';
  const body = `<p class="jp dim">${kind} · Tier ${n.tier} · costs ${n.cost} point${n.cost > 1 ? 's' : ''}</p>${n.type === 'passive' ? (r ? `<p class="jp"><b>Now:</b> ${skText(n, r)}</p>` : '') + (r < n.max ? `<p class="jp"><b>${r ? 'Next' : 'Rank 1'}:</b> ${skText(n, r + 1)}</p>` : '') : `<p class="jp">${n.desc}</p>`}${why ? `<p class="jp lack">${why}</p>` : ''}`;
  jSheet(n.name, body, `${!why ? `<button class="jbtn go" data-a="learn" data-id="${n.id}">${r ? 'Upgrade' : 'Learn'} · ${n.cost} pt${n.cost > 1 ? 's' : ''}</button>` : `<button class="jbtn" disabled>${n.fx ? (r >= n.max ? 'Fully learned' : 'Not yet') : 'Coming later'}</button>`}`); }

// ================= Monsters =================
const monChain = () => { const out = []; let sp = S.mon.sp || 'emberkin', lv = 1; while (sp && SPECIES[sp] && out.length < 4) { out.push([sp, lv]); const e = SPECIES[sp].evo; if (!e) break; sp = e[0]; lv = e[1]; } return out; };
const monJob = () => S.mon.job ? 'farm' : 'party';
const MON_MORE = { pow: 'Each point makes its attacks and spells hit harder.', vit: 'Each point adds 6 to its maximum health.', def: 'Each point makes hits on it do less damage.', spd: 'Each point makes it attack a little more often.' };
// The Elemental Guide (design/Combat_Expansion_v2.0.docx): all ten elements and the whole chart, open from the start. Everything it shows
// is read from EL and STATUS in src/game.js, the same table the fight uses; nothing is written down twice.
function elGuideBody(pick, chart) { J.elg = { el: pick || (J.elg && J.elg.el) || SPECIES[monSp()].type || 'Ember', chart: chart == null ? !!(J.elg && J.elg.chart) : chart }; const E = J.elg.el, hex = c => '#' + c.toString(16).padStart(6, '0');
  const chip = (t, x) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px 2px 4px;border-radius:7px;background:#E4D4B0;font-weight:700;font-size:13px;white-space:nowrap">${jIcon(elBadge(t))}${t}${x ? ` <small style="opacity:.75">${x}</small>` : ''}</span>`;
  const list = (ts, x) => ts.length ? `<span style="display:flex;flex-wrap:wrap;gap:6px">${ts.map(t => chip(t, x)).join('')}</span>` : '<small>None</small>';
  const picker = `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:10px">${EL.order.map(t => `<button class="jopt${t === E ? ' on' : ''}" data-a="elpick" data-k="${t}" style="display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;min-height:48px">${jIcon(elBadge(t))}<small style="font-size:11.5px">${t}</small></button>`).join('')}</div>`;
  let body;
  if (!J.elg.chart) { const D = STATUS[EL.status[E]], who = Object.values(SPECIES).filter(Q => Q.type === E && Q.stage === 1).map(Q => Q.name);
    body = picker + `<div class="jcard on" style="border-left:6px solid ${hex(EL.col[E])}"><b style="font-size:18px;display:flex;align-items:center;gap:6px">${jIcon(elBadge(E))}${E}</b>
      <small style="display:block;margin:8px 0 3px"><b>Strong against</b> (its attacks do ${EL.STRONG}×)</small>${list(EL.strong[E], EL.STRONG + '×')}
      <small style="display:block;margin:8px 0 3px"><b>Weak against</b> (it takes ${EL.STRONG}× from these)</small>${list(elWeakTo(E), EL.STRONG + '×')}
      <small style="display:block;margin:8px 0 3px"><b>Resists</b> (it takes ${EL.RESIST}× from these)</small>${list(elResists(E), EL.RESIST + '×')}
      <small style="display:flex;align-items:center;gap:6px;margin:10px 0 3px">${ASSETS['st_' + EL.status[E]] ? `<img src="${ASSETS['st_' + EL.status[E]]}" alt="" style="width:32px;height:32px;image-rendering:pixelated">` : ''}<span><b>Status: ${D.name}</b> · ${D.dur}s</span></small><small style="display:block">${D.text}</small>
      ${(() => { const rx = REACT.filter(R => R.by === E || STATUS[R.set].el === E); return rx.length ? `<small style="display:block;margin:10px 0 3px"><b>Reactions</b></small>${rx.map(R => `<small style="display:block"><b>${R.name}:</b> ${R.text}</small>`).join('')}` : ''; })()}
      <small style="display:block;margin-top:8px"><b>Runestone:</b> ${RUNE_GEM[E]}, set in a weapon at Bram's smithy</small>
      ${who.length ? `<small style="display:block;margin-top:8px;opacity:.8">${E} Bloombeasts: ${who.join(', ')}</small>` : `<small style="display:block;margin-top:8px;opacity:.8">No ${E} Bloombeasts found yet.</small>`}</div>
      <p class="jhint">Only elemental damage is changed: a Bloombeast's attack is all its own element, a plain weapon blow is always 1×. A Bloombeast's attack has a ${Math.round(ST_CHANCE * 100)}% chance to leave its status; a weapon with a Runestone adds that stone's element on top of the blow. Foes' blows can leave their status on you and your Bloombeast too.</p>`; }
  else { const cell = v => `<td style="text-align:center;padding:3px 0;font-size:11px;font-weight:700;border:1px solid #CDBB93;background:${v > 1 ? '#BFDDA0' : v < 1 ? '#E9B4A6' : '#F4E8CC'};color:#3A3A50">${v > 1 ? '▲' : v < 1 ? '▼' : ''}${v}</td>`, hd = t => `<span title="${t}" style="display:inline-flex">${jIcon(elBadge(t))}</span>`;
    body = `<p class="jhint" style="margin-top:0">Rows attack, columns defend. ▲ ${EL.STRONG} strong · ▼ ${EL.RESIST} resisted · 1 even.</p><div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;min-width:300px;table-layout:fixed"><tr><th></th>${EL.order.map(t => `<th style="padding:2px 0">${hd(t)}</th>`).join('')}</tr>
      ${EL.order.map(a => `<tr><th style="padding:2px 0">${hd(a)}</th>${EL.order.map(d => cell(elMult(a, d))).join('')}</tr>`).join('')}</table></div>
      <p class="jhint">${EL.order.map(t => `${t}`).join(' · ')}: in that order, across and down.</p>`; }
  return [body, `<button class="jbtn" data-a="elchart">${J.elg.chart ? 'One element at a time' : 'Full chart'}</button>`]; }
function elGuide(pick, chart) { if (J.tab === 'types') { elGuideBody(pick, chart); return J.draw(); } const [b, f] = elGuideBody(pick, chart); jSheet('Elemental Guide', b, f); }
// the type chart as its own page (10 Dec 2026, the developer: "the type chart being its own menu"); opened from the index and from Party & box
JP.types = { render() { const [b, f] = elGuideBody(J.elg ? J.elg.el : null, J.elg ? J.elg.chart : false); return { title: 'Type chart', sub: 'Elements, statuses and reactions', main: b, foot: f }; }, act(a, el) { elGuideAct(a, el); } };
const elGuideAct = (a, el) => { if (a === 'elguide') return elGuide(el.dataset.k || null, false), true; if (a === 'elpick') return elGuide(el.dataset.k, false), true; if (a === 'elchart') return elGuide(null, !(J.elg && J.elg.chart)), true; return false; };
// the Bloombeast collection (7 Dec 2026, the developer's ask, no friendships): the ten Rootwood Bloombeasts you can rescue, each a silhouette
// until one is yours, with a reward at 5 and at 10 (DEX_REWARD, starting values for the developer to tune; S.dexClaim, new field).
// Found = rescued once (S.seen) or any Bloombeast you have of that line, so saves from before S.seen count too.
const DEX_REWARD = { 3: { gold: 300, veg_biscuit: 3 }, 5: { gold: 1000, rune: 2, glow_treat: 5 } };   /* at 3 and 5 of the Rootwood's five since 11 Dec 2026 (were 5 and 10) */
// a reward is claimed under 'n3'/'n5'; a save that claimed the old 5 or 10 keeps it as claimed
const dexClaimed = k => { const cl = S.dexClaim || {}; return !!(cl['n' + k] || (k === 3 ? cl[5] : cl[10])); };
const dexIn = list => { const { have } = dexHave(); return list.filter(q => have.has(q.sp)).length; };
const DEX_ROOM = { rocky: 'rocky', logs: 'fallen-log', clearing: 'clearing', pond: 'pond', ruins: 'ruined', workshop: 'workshop', roots: 'root', crossroads: 'crossroads' };
function dexFound() { const have = new Set(Object.keys(S.seen || {})); for (const c of monAll()) if (c && SPECIES[c.sp]) have.add(SPECIES[c.sp].line || c.sp); return RW_CREATURES.filter(q => have.has(q.sp)).map(q => q.sp); }
function dexDue() { const n = dexFound().length; return Object.keys(DEX_REWARD).some(k => n >= +k && !dexClaimed(+k)); }
const dexGift = n => Object.entries(DEX_REWARD[n]).map(([k, v]) => k === 'gold' ? [k, v] : k === 'rune' ? [runeId(SPECIES[monSp()].type, v), 1] : [k, v]);
// The whole collection (10 Dec 2026, the developer: "as many bloombeasts as the game has"): every Bloombeast line in the game, by where it's
// found: the three first partners, the Rootwood's ten, the Sunken Hollows' eight. dexFound() still means the Rootwood's (its rewards and
// awards count those); dexHave()/dexAll() count everything. A line's grown forms show as pips once you've had that form.
const DEX_REGS = () => [
  { k: 'starter', name: 'First partners', list: STARTERS.map(sp => ({ sp })), where: q => q.sp === starterOf() ? 'Your first partner' : "At Hollis's camp" },
  { k: 'rootwood', name: 'The Rootwood', list: RW_CREATURES },
  { k: 'hollows', name: 'The Sunken Hollows', list: SH_CREATURES.filter(q => SPECIES[q.sp]), lock: () => typeof shOpen === 'function' && !shOpen() ? 'Opens once the Rootwood is restored' : '' },
  ...DEX_LATER.map(([k, name, list]) => ({ k, name, list: list.map(q => q.sp ? q : { ...q, sp: 'later_' + q.name.toLowerCase() }), later: 1, lock: () => 'Beyond the Rootgate, still to come' })) ];
function dexHave() { const have = new Set(Object.keys(S.seen || {})), forms = new Set(Object.keys(S.seen || {}));
  for (const c of monAll()) if (c && SPECIES[c.sp]) { have.add(SPECIES[c.sp].line || c.sp); forms.add(c.sp); }
  for (const sp of STARTERS) have.add(sp);   /* you've met all three at Hollis's camp */
  return { have, forms }; }
const dexAll = () => { const { have } = dexHave(); let n = 0, t = 0; for (const R of DEX_REGS()) for (const q of R.list) { t++; if (have.has(q.sp)) n++; } return [n, t]; };
const dexLabel = () => { const [n, t] = dexAll(); return `${n}/${t}`; };
function dexSheet() { const { have, forms } = dexHave(), cl = S.dexClaim || {}, n = dexFound().length;
  const card = (q, R) => { if (!SPECIES[q.sp]) return `<div style="background:#5a46280f;border:1px dashed #c9b48a;border-radius:10px;padding:6px;text-align:center;line-height:1.25"><div style="height:58px;display:flex;align-items:center;justify-content:center;font:700 28px Fable,Georgia,serif;opacity:.3">?</div><b style="display:block">???</b><small style="display:block;opacity:.75;font-size:12px">${R.name}</small></div>`;
    const P = SPECIES[q.sp], on = have.has(q.sp), mine = monAll().some(c => c && (SPECIES[c.sp].line || c.sp) === q.sp);
    const ch = chainOf(q.sp).slice(1), pips = ch.length ? `<small style="display:block;font-size:12px">${ch.map(([sp, lv]) => forms.has(sp) ? `→ ${SPECIES[sp].name}` : `→ ? (Lv ${lv})`).join(' ')}</small>` : '';
    const where = R.where ? R.where(q) : on ? (mine ? 'Rescued' : 'Rescued once') : R.later ? R.name : `Caged in ${q.kinds.map(k => DEX_ROOM[k] || k).join(' or ')} rooms, depth ${q.d0}-${q.d1}`;
    return `<div style="background:#5a46280f;border:1px solid #c9b48a;border-radius:10px;padding:6px;text-align:center;line-height:1.25"><div style="height:58px;display:flex;align-items:center;justify-content:center;${on ? '' : 'filter:brightness(0) opacity(.28)'}">${ASSETS['pt_' + q.sp] ? monPortrait(q.sp, 52) : monPic(q.sp, 52)}</div><b style="display:block">${on ? P.name : '???'}</b><small style="display:block">${q.rarity ? q.rarity + (on ? ' · ' : '') : ''}${on ? P.type : ''}</small><small style="display:block;opacity:.75;font-size:12px">${where}</small>${on ? pips : ''}</div>`; };
  const secs = DEX_REGS().map(R => { const got = R.list.filter(q => have.has(q.sp)).length, lock = R.lock && R.lock();
    return `<h3 class="jh3">${R.name} · ${got} of ${R.list.length}</h3>${lock ? `<p class="jp" style="opacity:.75">${lock}</p>` : ''}<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px">${R.list.map(q => card(q, R)).join('')}</div>`; }).join('');
  const rew = Object.keys(DEX_REWARD).map(Number).map(k => { const txt = dexGift(k).map(([id, v]) => id === 'gold' ? v + 'g' : `${v > 1 ? v + ' ' : 'a '}${itemName(id)}`).join(', ');
    return `<div class="jcard" style="display:flex;gap:8px;align-items:center;padding:6px 8px"><div style="flex:1"><b style="display:block">${k} of the Rootwood's ${RW_CREATURES.length}</b><small>${txt}</small></div>${dexClaimed(k) ? '<small class="ok">✓ Claimed</small>' : `<button class="jbtn go sm" data-a="dexclaim" data-k="${k}"${n >= k ? '' : ' disabled'}>${n >= k ? 'Claim' : `${n}/${k}`}</button>`}</div>`; }).join('');
  const [all, tot] = dexAll();
  return jSheet(`Bloombeast collection · ${all} of ${tot}`, `<p class="jp">Every Bloombeast you've met or set free is written in here, by where it lives.</p>${secs}<h3 class="jh3">Rewards</h3>${rew}`); }
function dexClaim(k) { const cl = S.dexClaim = S.dexClaim || {}; if (dexClaimed(k) || dexFound().length < k || !DEX_REWARD[k]) return;
  const g = dexGift(k); if (g.some(([id, v]) => id !== 'gold' && !invRoom(id, v))) return toast('Your inventory is full!');
  for (const [id, v] of g) { if (id === 'gold') S.gold += v; else addItem(id, v); } cl['n' + k] = 1; save(); ui(); sfx('quest'); toast('Collection reward: ' + g.map(([id, v]) => id === 'gold' ? `+${v}g` : `+${v} ${itemName(id)}`).join(', '), 3000); dexSheet(); }
// a Bloombeast's line from its first form (any creature, not only the one beside you)
const chainOf = sp0 => { const out = []; let sp = sp0 || 'emberkin', lv = 1; while (sp && SPECIES[sp] && out.length < 4) { out.push([sp, lv]); const e = SPECIES[sp].evo; if (!e) break; sp = e[0]; lv = e[1]; } return out; };
// who travels with you and who rests at home, with the moves you can make from here (by id)
function monTeamTab(sel) { const home = !S.run, team = S.team || [], ranch = S.ranch || [], job = monJob();
  const row = (c, where, btns) => { const f = c === S.mon ? monSp() : formAt(c.sp, c.lv), Q = SPECIES[f]; return `<div class="jcard${c === sel ? ' on' : ''}"><div style="display:flex;gap:10px;align-items:center"><span>${monPic(f, 40)}</span><div style="flex:1"><b style="display:block">${c.name}${c.fabled ? ' ★ Fabled' : ''}</b><small style="display:block">Lv ${c.lv} · ${Q.name} · ${Q.type} · ${ROLES[Q.role].name}</small><small style="display:block">${where}${Q.standin ? ' · walking sprite to come' : ''}</small></div></div>${btns ? `<div class="row" style="justify-content:flex-end;gap:6px;margin-top:6px">${btns}</div>` : ''}</div>`; };
  return `<h3 class="jh3">With you (${1 + team.length} of ${TEAM_MAX})</h3>` + row(S.mon, job === 'farm' ? 'Working on the farm' : 'Beside you now', '') +
    team.map(c => row(c, 'In your party', `<button class="jbtn go" data-a="tswap" data-k="${c.id}">Send out</button>${home ? `<button class="jbtn" data-a="thome" data-k="${c.id}">Send home</button>` : ''}`)).join('') +
    `<h3 class="jh3">At home (${ranch.length})</h3>` + (ranch.length ? ranch.map(c => row(c, 'Resting in the valley', home ? (1 + team.length < TEAM_MAX ? `<button class="jbtn go" data-a="tjoin" data-k="${c.id}">Add to party</button>` : '<small>Party full</small>') : '')).join('') : '<p class="jhint">Nobody yet. A trapped Bloombeast waits somewhere around depth 6 or 7 of every expedition.</p>') +
    (home ? '' : '<p class="jhint">You can change who is at home once you are back in the valley.</p>'); }
// the profile of a Bloombeast that isn't beside you: its growth and abilities as they stand, and where it is
// a farm job for a Bloombeast at home (10 Dec 2026): Rowan's ranch lets RANCH_WORK of the herd work the farm while your partner fights
function herdJobCard(c, Q, inTeam) { const J0 = JOBS[Q.type], n = herdWork(), on = herdJobs().includes(c);
  if (!J0) return `<div class="jcard off"><b>Farm worker</b><small>${Q.type} Bloombeasts have no farm job yet.</small></div>`;
  const what = `<b>Farm worker: ${J0.name}</b><small>${J0.desc}</small>`;
  if (!n) return `<div class="jcard off">${what}<small>Once Rowan's ranch stands, a Bloombeast from your herd can work the farm while your partner fights beside you, and Rowan's Bloombeast Den lets more of them work. Until then only the one beside you can take a job.</small></div>`;
  if (inTeam) return `<div class="jcard off">${what}<small>It's travelling in your party. Send it home to give it a farm job.</small></div>`;
  return `<div class="jcard ${on ? 'on' : ''}">${what}<small>${on ? `Working a ${jobSize(c)}×${jobSize(c)} patch. Skill ${kStars(jobLv(c), 5)}` : `${n} of your herd can work at a time (${herdJobs().length} working now)${denLv() ? '' : '. Rowan\'s Bloombeast Den lets more work'}.`}</small></div>`; }
function monOther(st, c, side) { const f = formAt(c.sp, c.lv), Q = SPECIES[f], team = S.team || [], inTeam = team.includes(c), nx = Math.round(xpNext(c.lv) * .9);
  const head = `<div class="jport sm">${monPic(f, 60)}</div><div class="jsd"><b>${c.name}${c.fabled ? ' ★' : ''} · Lv ${c.lv}</b><span class="badges row">${jIcon(elBadge(Q.type))}<small>${Q.type}</small>${jIcon('role_' + Q.role)}<small>${ROLES[Q.role].name}</small></span>${jMeter('XP', c.xp || 0, nx, 'xp')}<small>${inTeam ? 'Travelling in your party' : 'Resting at home'} · Special: <b>${Q.move}</b></small><span style="display:flex;gap:6px;margin-top:6px"><button class="jbtn" data-a="elguide" data-k="${Q.type}" style="font-size:13px">Elemental Guide</button><button class="jbtn" data-a="dex" style="font-size:13px">Collection ${dexLabel()}</button></span></div>`;
  const t = ['grow', 'abil', 'job', 'team'].includes(st.t) ? st.t : 'grow'; let main = '', foot = '';
  if (t === 'grow') { const evo = Q.evo, p0 = st.pend || (st.pend = {}), pts0 = c.pts || 0, left0 = pts0 - pendSum(p0), opts0 = pts0 ? `<b>${left0}</b> point${left0 === 1 ? '' : 's'} to spend` : 'No points to spend. It gets 3 each level.';   /* any Bloombeast's points can be spent from its own page (14 Dec 2026, the developer) */
    if (pendSum(p0)) foot = `<button class="jbtn" data-a="mundo">Undo</button><button class="jbtn go" data-a="mok">Confirm +${pendSum(p0)}</button>`;
    main = `<h3 class="jh3">How it grows</h3>${monGrowHtml(c.sp)}${potHtml(c)}<div class="jpts">${opts0}</div>${Object.keys(MON_STATS).map(k => jStatRow(jIcon('st_' + MSK[k]), MON_STATS[k][0], monStatOf(c, k), p0[k] || 0, pts0 ? left0 > 0 : null, k, 'm')).join('')}`
    + `<h3 class="jh3">Evolution</h3>${evo ? `<p class="jp">Stage ${Q.stage || 1}. Evolves into <b>${SPECIES[evo[0]].name}</b> at level ${evo[1]}.</p>${jMeter('Lv', c.lv, evo[1], 'xp', `${c.lv}/${evo[1]}`)}` : `<p class="jp">Stage ${Q.stage || 1}: its final form.</p>`}`; }
  if (t === 'abil') main = chainOf(c.sp).map(([s, lv]) => { const A = SPECIES[s], on = c.lv >= lv; return `<div class="jabil${on ? '' : ' off'}"><span class="ji">${on ? jIcon(elBadge(A.type)) : SVGI.lock}</span><div><b>${A.move}</b><small>${A.type} · ${ROLES[A.role].name} · ${on ? 'learned' : `unlocks at level ${lv} as ${A.name}`}</small><small class="dim">${ROLES[A.role].desc}</small></div></div>`; }).join('');
  if (t === 'job') main = `<div class="jcard ${inTeam ? 'on' : ''}"><b>Expedition party</b><small>${inTeam ? 'Comes on expeditions; send it out to have it beside you.' : 'Resting at home: add it to your party to take it along.'}</small></div>
    ${herdJobCard(c, Q, inTeam)}`;
  if (t === 'team') main = monTeamTab(c);
  if (t === 'job' && !inTeam && herdWork() && JOBS[Q.type] && !S.run) foot = c.job && herdJobs().includes(c) ? `<button class="jbtn" data-a="harea" data-k="${c.id}">Move work area</button><button class="jbtn go" data-a="hrecall" data-k="${c.id}">Stop work</button>` : `<button class="jbtn go" data-a="hwork" data-k="${c.id}">Give it a farm job</button>`;
  else if (foot) { /* the Growth tab's Confirm */ }
  else if (inTeam && !S.mon.job) foot = `<button class="jbtn go" data-a="tswap" data-k="${c.id}">Send out ${c.name}</button>`;
  else if (!inTeam && !S.run) foot = 1 + team.length < TEAM_MAX ? `<button class="jbtn go" data-a="tjoin" data-k="${c.id}">Add to party</button>` : '<small>Your party is full</small>';
  return { title: c.name, sub: Q.name, sum: J.tall ? head : side, tabs: [['grow', 'Growth'], ['abil', 'Abilities'], ['job', 'Job'], ['team', 'Team']], tab: t, main: J.tall ? main : `<div class="jmhead">${head}</div>` + main, foot, cls: J.tall ? '' : 'monld' }; }
JP.mon = {
  render(st) { const sp = monSp(), P = SPECIES[sp], R = ROLES[monRole()], job = monJob(), named = S.named;
    if (!named) return { title: 'Bloombeasts', main: '<p class="jhint">You haven\'t met your partner yet.</p>' };
    const team = S.team || [], ranch = S.ranch || [], total = 1 + team.length + ranch.length;
    // every Bloombeast by its own id, so two of one kind are never mixed up
    const card = c => { const me = c === S.mon, f = me ? sp : formAt(c.sp, c.lv), Q = SPECIES[f], role = me ? monRole() : Q.role, where = me ? (job === 'farm' ? `Working: ${JOBS[Q.type].name}` : 'Beside you') : team.includes(c) ? 'Travelling with you' : herdJobs().includes(c) && JOBS[Q.type] ? `Working: ${JOBS[Q.type].name}` : 'Resting at home';
      return `<button class="jmon${me ? ' me' : ''}" data-a="prof" data-k="${c.id}"><span class="mp">${monPic(f, 56)}</span><b>${c.name}${c.fabled ? ' ★' : ''}</b><small>Lv ${c.lv} · ${Q.name}</small>
        <span class="badges"><span title="${Q.type}">${jIcon(elBadge(Q.type))}</span><span title="${ROLES[role].name}">${jIcon('role_' + role)}</span></span>
        <small class="job">${where}</small>${me ? (S.mon.down ? '<small class="lack">Fainted</small>' : jMeter('', S.mon.hp, monMax(), 'hp', '')) : ''}</button>`; };
    const guide = `<button class="jbtn go jparty" data-a="party" style="width:100%;margin-bottom:6px">Party &amp; box: swap who travels with you</button><div class="row" style="display:flex;gap:6px;margin-bottom:8px"><button class="jbtn" data-a="elguide" style="flex:1">Elemental Guide</button><button class="jbtn" data-a="dex" style="flex:1">Collection ${dexLabel()}${dexDue() ? ' •' : ''}</button></div>`;
    const party = `<h3 class="jh3">Your party · ${1 + team.length} of ${TEAM_MAX}</h3><div class="jgrid2 mons">${[S.mon, ...team].map(card).join('')}</div>
      ${job === 'farm' ? `<p class="jhint">${S.mon.name} is working on the farm, so it stays home on expeditions${team.length ? ` and ${team[0].name} goes first` : ''}. Bring it back from its Job page.</p>` : ''}
      <h3 class="jh3">At home · ${ranch.length}</h3>${ranch.length ? `<div class="jgrid2 mons">${ranch.map(card).join('')}</div>` : '<p class="jhint">Nobody yet. Free trapped Bloombeasts deep in the Rootwood and they join you; the rest wait here.</p>'}`;
    const c = st.view === 'prof' && monById(st.id) || null, sel = c || S.mon;
    if (!c && J.tall) return { title: 'Levelling', sub: total === 1 ? '1 partner' : `${total} Bloombeasts`, main: guide + party };
    // landscape: the list down the left, the one you picked on the right
    const side = !J.tall ? `<div class="jmlist" role="list"><button class="jbtn go" data-a="party" style="width:100%;margin-bottom:4px;font-size:13px">Party &amp; box</button>${monAll().map(m => { const f = m === S.mon ? sp : formAt(m.sp, m.lv); return `<button class="jmrow${m === sel ? ' on' : ''}" data-a="pick" data-k="${m.id}" role="listitem"><span class="mp">${monPic(f, 32)}</span><b>${m.name}${m.fabled ? ' ★' : ''}</b><small>Lv ${m.lv}${m === S.mon ? (job === 'farm' ? ' · working' : ' · beside you') : team.includes(m) ? ' · party' : ' · home'}</small></button>`; }).join('')}</div>` : '';
    if (sel !== S.mon) return monOther(st, sel, side);
    // a monster's profile (and, in landscape, the profile is shown straight away beside the journal's left column)
    const sum = `<div class="jport sm">${monPic(sp, 60)}</div><div class="jsd"><b>${S.mon.name} · Lv ${S.mon.lv}</b><span class="badges row">${jIcon(elBadge(P.type))}<small>${P.type}</small>${jIcon('role_' + monRole())}<small>${R.name}</small></span>
      ${S.mon.down ? '<small class="lack">Fainted: back on its feet soon</small>' : jMeter('HP', S.mon.hp, monMax(), 'hp')}${jMeter('XP', S.mon.xp, monNext(), 'xp')}<small>Special: <b>${P.move}</b></small><span style="display:flex;gap:6px;margin-top:6px"><button class="jbtn" data-a="elguide" data-k="${P.type}" style="font-size:13px">Elemental Guide</button><button class="jbtn" data-a="dex" style="font-size:13px">Collection ${dexLabel()}${dexDue() ? ' •' : ''}</button></span></div>`;
    let main = '', foot = '';
    if (st.t === 'grow') { const pts = S.mon.pts || 0, p = st.pend, left = pts - pendSum(p);
      main = `<h3 class="jh3">How it grows</h3>${monGrowHtml(S.mon.sp)}${potHtml(S.mon)}<div class="jpts">${pts ? `<b>${left}</b> point${left === 1 ? '' : 's'} to spend` : 'No points to spend. It gets 3 each level.'}</div>${Object.keys(MON_STATS).map(k => jStatRow(jIcon('st_' + MSK[k]), MON_STATS[k][0], monStat(k), p[k] || 0, pts ? left > 0 : null, k, 'm')).join('')}`;
      const evo = P.evo, bond = S.mon.bond || 0, hearts = Math.floor(bond / 200);
      main += `<h3 class="jh3">Evolution</h3>${evo ? `<p class="jp">Stage ${P.stage}. Evolves into <b>${SPECIES[evo[0]].name}</b> at level ${evo[1]}.</p>${jMeter('Lv', S.mon.lv, evo[1], 'xp', `${S.mon.lv}/${evo[1]}`)}` : `<p class="jp">Stage ${P.stage}: its final form.</p>`}
        <h3 class="jh3">Bond</h3><p class="jp">${hearts ? '♥'.repeat(Math.min(5, hearts)) + ' ' : ''}Pet, play fetch or feed your companion. A full trough also helps overnight. Each heart gives it 2% more damage and health (up to 5 hearts)${bondPct() ? `: +${bondPct()}% now` : ''}.</p>${jMeter('', hearts >= 5 ? 200 : bond % 200, 200, 'bond', hearts >= 5 ? 'Max' : `${Math.floor((bond % 200) / 2)}%`)}<p class="jhint">${careSummary(S.mon)}</p>`;
      if (pendSum(p)) foot = `<button class="jbtn" data-a="mundo">Undo</button><button class="jbtn go" data-a="mok">Confirm +${pendSum(p)}</button>`; }
    if (st.t === 'abil') { const role = monRole(), mult = { ...MON_ROLE_MUL, tank: 1 }[role] || 1, cd = monCd(role) / 1000;
      main = monChain().map(([s, lv]) => { const Q = SPECIES[s], on = S.mon.lv >= lv, m = { melee: 1.3, tank: 1, ranged: 1.1, magic: 1.3 }[Q.role] || 1;
        return `<div class="jabil${on ? '' : ' off'}"><span class="ji">${on ? jIcon(elBadge(Q.type)) : SVGI.lock}</span><div><b>${Q.move}</b><small>${Q.type} · ${ROLES[Q.role].name} · ${on ? `about ${Math.round(monStat('pow') * monMul() * m)} damage${Q.role === 'magic' ? ' to everything near the target' : ''} · every ${cd.toFixed(1)}s` : `Unlocks at level ${lv} as ${Q.name}`}</small><small class="dim">${ROLES[Q.role].desc}</small></div></div>`; }).join('')
        + '<p class="jhint">Abilities come by themselves as it levels and evolves.</p>'; }
    if (st.t === 'job') { const J0 = JOBS[P.type];
      main = `<div class="jcard ${job === 'party' ? 'on' : ''}"><b>Expedition companion</b><small>${job === 'party' ? 'Active · follows you and fights beside you' : 'Not now'}</small>${job === 'party' ? jMeter('HP', S.mon.hp, monMax(), 'hp') : ''}</div>
        <div class="jcard ${job === 'farm' ? 'on' : ''}"><b>Farm worker: ${J0.name}</b><small>${J0.desc}</small><small>Works a ${jobSize()}×${jobSize()} patch. Skill ${kStars(jobLv(), 5)}</small>${job === 'farm' ? '<small>While it works it stays on the farm and won\'t fight.</small>' : ''}</div>
        `
        + `<p class="jhint">${job === 'farm' ? `While ${S.mon.name} works, it stays home on expeditions${(S.team || []).length ? `: send out ${(S.team || []).map(t => t.name).join(' or ')} from the Team page to have someone beside you` : ''}.` : `A farm job keeps ${S.mon.name} on the farm: it won't follow you or come on expeditions${(S.team || []).length ? `, and ${S.team[0].name} can take its place beside you` : ''}. Only this Bloombeast changes.`}</p>`;
      foot = job === 'farm' ? `<button class="jbtn" data-a="area">Move work area</button><button class="jbtn go" data-a="recall">Bring back</button>` : `<button class="jbtn go" data-a="towork">Give it a farm job</button>`; }
    if (st.t === 'team') main = monTeamTab(S.mon);
    const r = { title: S.mon.name, sub: P.name, sum: J.tall ? sum : side, tabs: [['grow', 'Growth'], ['abil', 'Abilities'], ['job', 'Job'], ['team', 'Team']], tab: st.t, main: J.tall ? main : `<div class="jmhead">${sum}</div>` + main, foot, cls: J.tall ? '' : 'monld' };
    return r; },
  tab(st, t) { st.t = t; },
  act(a, el, st) { const who = st.view === 'prof' && monById(st.id) || S.mon, p = st.pend || (st.pend = {}), k = el.dataset.k, pts = who.pts || 0;   /* the Bloombeast whose page is open (any of them, 14 Dec 2026) */
    if (elGuideAct(a, el)) return;
    if (a === 'dex') return dexSheet();
    if (a === 'party') return J.close(openParty);
    if (a === 'dexclaim') return dexClaim(+el.dataset.k);
    if (a === 'prof') { const id = +k; if (!monById(id)) return; return J.into(s => { s.view = 'prof'; s.id = id; s.pend = {}; }); }
    if (a === 'pick') { const id = +k; if (!monById(id) || id === st.id) return; st.view = 'prof'; st.id = id; st.pend = {}; return J.draw('tab'); }   /* landscape: the list stays, the right side changes */
    // team changes find the creature by its id again when you tap, so a stale button can't move the wrong one
    if (a === 'tswap') { const i = (S.team || []).findIndex(c => c.id === +k); if (i >= 0) monSwap(i); return J.draw(); }
    if (a === 'thome') { if (S.run) return toast('You can change who is at home once you are back in the valley.', 2200); const i = (S.team || []).findIndex(c => c.id === +k); if (i < 0) return; const c = S.team.splice(i, 1)[0]; (S.ranch = S.ranch || []).push(c); save(); toast(`${c.name} heads home`, 1400); return J.draw(); }
    if (a === 'tjoin') { if (S.run) return toast('You can change who is at home once you are back in the valley.', 2200); if (1 + (S.team || []).length >= TEAM_MAX) return toast(`Your party is full: ${TEAM_MAX} travel together.`, 2000);
      const i = (S.ranch || []).findIndex(c => c.id === +k); if (i < 0) return; const c = S.ranch.splice(i, 1)[0]; c.job = null; if (window.scene && scene.herdMons) scene.herdMons(); (S.team = S.team || []).push(c); save(); toast(`${c.name} joins your party`, 1400); return J.draw(); }
    if (a === 'minc' && pts - pendSum(p) > 0) { p[k] = (p[k] || 0) + 1; return J.draw(); }
    if (a === 'mdec' && p[k]) { p[k]--; if (!p[k]) delete p[k]; return J.draw(); }
    if (a === 'mundo') { st.pend = {}; return J.draw(); }
    if (a === 'mok') { const n = Math.min(pts, pendSum(p)); if (!n) return; who.st = who.st || {}; for (const [s, v] of Object.entries(p)) { who.st[s] = (who.st[s] || 0) + v; if (s === 'vit' && typeof who.hp === 'number') who.hp += 6 * v; } who.pts = pts - n; st.pend = {}; save(); ui(); toast(`+${n} point${n > 1 ? 's' : ''} for ${who.name}`, 1200); return J.draw(); }
    if (a === 'sinfo') return jSheet(MON_STATS[k][0], `<div class="jinfo"><span class="ji big">${jIcon('st_' + MSK[k], '2px')}</span><div><p class="jp">${MON_STATS[k][1]}</p><p class="jp dim">${MON_MORE[k]}</p><p class="jp">Now <b>${st.view === 'prof' && monById(st.id) ? monStatOf(monById(st.id), k) : monStat(k)}</b>.</p></div></div>`);
    if (a === 'towork') return jConfirm('Give it a farm job?', `${S.mon.name} will work as a <b>${JOBS[SPECIES[monSp()].type].name}</b> on a patch you choose. While it works it stays on the farm and won't follow you or fight.${(S.team || []).length ? ` ${S.team[0].name} can be sent out in its place from the Team page.` : ''} You can bring it back from here.`, 'Choose a patch', () => J.close(chooseWorkArea));
    if (a === 'area') return J.close(chooseWorkArea);
    if (a === 'hwork' || a === 'harea') { const c = monById(+k); if (!c || !(S.ranch || []).includes(c)) return; if (a === 'hwork' && !c.job && herdJobs().length >= herdWork()) return toast(`The ranch can spare ${herdWork()} worker${herdWork() > 1 ? 's' : ''} at a time. Stop someone else's work first.`, 2600); return J.close(() => chooseWorkArea(c)); }
    if (a === 'hrecall') { const c = monById(+k); if (!c) return; c.job = null; save(); if (window.scene && scene.herdMons) scene.herdMons(); toast(`${c.name} goes back to resting at the ranch`, 1600); return J.draw(); }
    if (a === 'recall') return jConfirm('Bring it back?', `${S.mon.name} will stop working its patch and follow you again.`, 'Bring back', () => { S.mon.job = null; save(); toast(S.mon.name + ' is following you again'); J.draw(); });
    if (a === 'cfm') { const f = J.confirm; J.confirm = null; jSheetClose(); if (f) f(); } },
};

// ================= Crafting =================
const craftHave = id => matHave(id);   /* your inventory, and your chests whenever you're at home (storeOn) */
const craftCan = (r, n = 1) => (!r.gold || S.gold >= r.gold * n) && Object.entries(r.need).every(([id, k]) => craftHave(id) >= k * n);   /* a coop or barn recipe also wants its gold (10 Dec 2026) */
const craftMax = r => r.site ? 1 : Math.min(99, r.gold ? Math.floor(S.gold / r.gold) : 99, ...Object.entries(r.need).map(([id, k]) => Math.floor(craftHave(id) / k)));
const craftState = r => craftCan(r) ? 'ready' : Object.entries(r.need).some(([id, k]) => craftHave(id) >= k) ? 'part' : 'miss';
const craftShort = () => { const seen = new Set(); return CRAFT_TABS.map(([nm]) => { const [a, b] = nm.split(' & '); let l = a; if (seen.has(l) && b) l = b[0].toUpperCase() + b.slice(1); if (seen.has(l)) l = nm; seen.add(l); return l; }); };
// Bram's anvil in three tabs, each copper first, then iron, then gold (7 Dec 2026, once every tool, weapon and armour came in every tier)
const SMITH_TABS = ['Tools', 'Weapons', 'Armour', 'Elemental'];
const smithGroup = id => (WEAPONS[id] && WEAPONS[id].el) || (ARMOUR[id] && ARMOUR[id].res) ? 3 : ITEMS[id].weapon ? 1 : ARMOUR[id] ? 2 : 0;
const smithRank = r => { if (ARMOUR[r.out] && /^(charm|ring)$/.test(ARMOUR[r.out].slot)) return 990; if (toolKind(r.out)) return toolTier(r.out) * 100 + Object.keys(TOOL_KIND).indexOf(toolKind(r.out)); if (GEAR_ORD[r.out] != null) return GEAR_ORD[r.out]; const n = r.need || {}; return (n.gold_bar ? 3 : n.iron_bar ? 2 : 1) * 100 + 99; };   /* by tier, then type or armour line */
// headings in the recipe grid (8 Dec 2026, the developer: "sort them more ergonomically"): at the anvil by metal (and armour line, element),
// in the journal's Armour tab by where it's worn
const SLOT_ORD = ['head', 'body', 'legs', 'feet', 'hand', 'charm', 'ring'], SLOT_HEAD = { head: 'Head', body: 'Body', legs: 'Legs', feet: 'Feet', hand: 'Shields', charm: 'Necklaces', ring: 'Rings' };
const smithHead = r => { const o = smithRank(r), T = GEAR_T.find(t => t.rank === Math.floor(o / 100)) || GEAR_T[0];
  if (smithGroup(r.out) === 3) { const E = Object.keys(GEAR_EL)[Math.max(0, Math.floor((o - 380) / 20))]; return E ? `${E} gear` : 'Elemental gear'; }
  if (toolKind(r.out)) return `${T.n} tools`;
  if (o === 990) return 'Charms and rings';
  if (ARMOUR[r.out] && GEAR_ORD[r.out] != null) { const li = Math.floor(o % 100 / 10); return li === 1 ? `${GEAR_A.light.names[T.rank - 1]}'s leather` : li === 2 ? `${GEAR_A.robe.names[T.rank - 1]}'s robes` : `${T.n} plate`; }
  return `${T.n} ${ARMOUR[r.out] ? 'armour' : 'weapons'}`; };
const craftHead = r => ARMOUR[r.out] ? SLOT_HEAD[ARMOUR[r.out].slot] || 'Other' : null;
const craftRank = r => ARMOUR[r.out] ? Math.max(0, SLOT_ORD.indexOf(ARMOUR[r.out].slot)) * 1000 + (ARMOUR[r.out].def || 0) : WEAPONS[r.out] ? WEAPONS[r.out].atk || 0 : 0;
const smithSees = r => (r.st || 0) <= Math.max(1, bTier('bram')) && (!r.learn || learned(r.learn));   /* steel and later wait for the smithy's later tiers; new kinds and elemental gear wait until learned (mastery or a blueprint) */
JP.craft = {
  render(st) { const q = st.q.trim().toLowerCase(), grp = (CRAFT_TABS[st.cat] || CRAFT_TABS[0])[2];   /* four groups, then that group's tabs (9 Dec 2026) */
    if (!CRAFT_TABS[st.cat]) st.cat = craftTab = 0;
    const gIcon = g => { const t = CRAFT_TABS.find(t => t[2] === g), id = t && t[1].find(x => ITEMS[x]); return id ? `<img src="${ASSETS[itemIcon(id)]}" alt="">` : ''; };
    const grpBar = smithOpen() ? '' : `<div class="jgrp" role="tablist">${CRAFT_GROUPS.map(g => `<button class="${g === grp && !q ? 'on' : ''}" data-a="grp" data-g="${g}" role="tab">${gIcon(g)}<span>${g}</span></button>`).join('')}</div>`;
    const smith = smithOpen(), gearTab = /^(Weapons|Armour)$/.test(CRAFT_TABS[st.cat][0]);
    let list = RECIPES.map((r, i) => [r, i]).filter(([r]) => ITEMS[r.out] && !(r.site && S[r.site]) && (smith ? r.smith && smithSees(r) && (q ? itemName(r.out).toLowerCase().includes(q) : smithGroup(r.out) === (st.scat || 0)) : !r.smith && (q ? itemName(r.out).toLowerCase().includes(q) : CRAFT_TABS[st.cat][1].includes(r.out))));
    if (smith) list.sort((a, b) => smithRank(a[0]) - smithRank(b[0]) || a[1] - b[1]);
    else if (gearTab) list.sort((a, b) => craftRank(a[0]) - craftRank(b[0]) || a[1] - b[1]);
    if (st.only) list = list.filter(([r]) => craftCan(r));
    const LBL = { ready: 'Ready', part: 'Some materials', miss: 'Missing materials' }, head0 = smith ? smithHead : gearTab ? craftHead : null;
    const key = [smith, st.scat, st.cat, q, st.only].join('|'), fresh = st._k !== key && jMotion(); st._k = key;   /* the cards slide in when the list changes, not on every redraw */
    let last = null, ci = 0;
    const cards = list.map(([r, i]) => { const s = craftState(r), h = head0 && head0(r), hd = h && h !== last ? `<h4 class="jgh${fresh ? ' in' : ''}">${h}</h4>` : ''; if (h) last = h;
      return `${hd}<button class="jrec${fresh ? ' in' : ''}" style="--i:${Math.min(ci++, 14)}" data-a="rec" data-i="${i}"><span class="pic"><img src="${ASSETS[itemIcon(r.out)]}" alt=""></span><b>${itemName(r.out)}${r.n > 1 ? ' ×' + r.n : ''}</b><small class="st ${s}"><i></i>${LBL[s]}</small></button>`; }).join('');
    const head = smith ? `${q ? `${list.length} result${list.length === 1 ? '' : 's'}` : SMITH_TABS[st.scat || 0]} · made at the anvil${st.only ? ' · craftable now' : ''}` : q ? `${list.length} result${list.length === 1 ? '' : 's'} for “${st.q.trim()}”` : `${CRAFT_TABS[st.cat][0]}${st.only ? ' · craftable now' : ''}${gearTab ? " · better gear is made at Bram's smithy" : ''}`;
    return { title: smith ? "Bram's Smithy" : 'Recipes', sum: `${grpBar}<label class="jsearch">${SVGI.search}<input type="search" data-in="q" placeholder="Search recipes" value="${st.q.replace(/"/g, '&quot;')}" autocomplete="off" enterkeyhint="search"></label><button class="jicon${st.only ? ' on' : ''}" data-a="filter" aria-label="Filter recipes">${SVGI.filter}</button>`,
      tabs: smith ? SMITH_TABS.map((nm, i) => { const r = RECIPES.find(r => r.smith && smithSees(r) && ITEMS[r.out] && smithGroup(r.out) === i); return [String(i), nm, r ? `<img src="${ASSETS[itemIcon(r.out)]}" alt="">` : '']; }) : CRAFT_TABS.map(([nm, ids, g], i) => { const id = ids.find(x => ITEMS[x]); return g === grp ? [String(i), nm, id ? `<img src="${ASSETS[itemIcon(id)]}" alt="">` : ''] : null; }).filter(Boolean), chips: true, tab: q ? '' : smith ? String(st.scat || 0) : String(st.cat),
      main: `<small class="jcount">${head}</small><div class="jgrid3">${cards || `<p class="jhint" style="grid-column:1/-1">${st.only ? 'Nothing here you can make right now.' : 'Nothing matches.'}</p>`}</div>`, cls: 'craft' }; },
  tab(st, t) { if (smithOpen()) st.scat = +t; else st.cat = craftTab = +t; st.q = ''; },
  input(k, el, st) { st.q = el.value; J.draw('content'); },
  act(a, el, st) {
    if (a === 'filter') return jSheet('Show', `<button class="jopt${st.only ? '' : ' on'}" data-a="fall"><b>All recipes</b><small>Everything in the category</small></button><button class="jopt${st.only ? ' on' : ''}" data-a="fnow"><b>Craftable now</b><small>Only what your materials cover</small></button>`);
    if (a === 'grp') { const i = CRAFT_TABS.findIndex(t => t[2] === el.dataset.g); if (i >= 0) { st.cat = craftTab = i; st.q = ''; sfx('click'); J.draw('tab'); } return; }
    if (a === 'fall' || a === 'fnow') { st.only = a === 'fnow'; jSheetClose(); return J.draw('content'); }
    if (a === 'rec') { st.pick = +el.dataset.i; st.n = 1; return recSheet(st); }
    if (a === 'qty') { const r = RECIPES[st.pick], m = Math.max(1, craftMax(r)); st.n = el.dataset.d === 'max' ? m : jClamp(st.n + +el.dataset.d, 1, Math.max(1, m)); return recSheet(st); }
    if (a === 'make') { const r = RECIPES[st.pick], n = st.n; if (!craftCan(r, n)) return toast('Not enough materials'); if (r.site) return J.close(() => buildAsk(r.site));   /* a coop or barn: choose its spot on the farm */ const old = toolKind(r.out) && Object.keys(r.need).find(id => toolKind(id) === toolKind(r.out)), slot = old ? S.inv.findIndex(q => q && q.id === old) : -1;   /* a better tool takes the old one's place in your hotbar */
      if (!invRoom(r.out, r.n * n) && slot < 0) return toast('Your inventory is full!');
      for (let k = 0; k < n; k++) { for (const [id, c] of Object.entries(r.need)) matTake(id, c); if (r.gold) S.gold -= r.gold; addItem(r.out, r.n); questEv('craft', r.out); } bloomReward(0xffbd73,'spark'); gainXP(2 * n);   /* a recipe with gold (a second forge) costs it too */
      if (slot >= 0 && !S.inv[slot]) { const j = S.inv.findIndex(q => q && q.id === r.out); if (j >= 0) { S.inv[slot] = S.inv[j]; S.inv[j] = null; } }
      else if (ITEMS[r.out] && (ITEMS[r.out].weapon || ITEMS[r.out].tool || ITEMS[r.out].place || MACH[r.out])) toHotbar(r.out);   /* what you make to use or place goes where you can tap it */
      save(); ui(); toast(`Made ${itemName(r.out)}${r.n * n > 1 ? ' ×' + r.n * n : ''}`, 1400); st.n = 1;
      const sh = $('jb').querySelector('.jsheet'); if (sh && jMotion()) sh.animate([{ boxShadow: '0 -6px 30px #f8d23988' }, { boxShadow: '0 -5px 24px #192c2540' }], { duration: 300 });
      sfx('sparkle'); J.draw('content'); recSheet(st); const pic = $('jb').querySelector('.jsheet .jrhead .pic'); if (pic) menuPop(pic, n * r.n); return; } },
};
function recSheet(st) { const r = RECIPES[st.pick]; if (!r) return; const it = ITEMS[r.out], n = st.n, own = S.bag[r.out] || 0, m = craftMax(r);
  const mats = Object.entries(r.need).map(([id, k]) => { const ok = craftHave(id) >= k * n; return `<div class="jmat ${ok ? 'ok' : 'lack'}"><span class="mi"><img src="${ASSETS[itemIcon(id)]}" alt=""></span><span>${itemName(id)}</span><b>${freeMat(id) ? '∞' : Math.min(craftHave(id), 9999)} / ${k * n}</b></div>`; }).join('');
  const lack = [...(r.gold && S.gold < r.gold ? [`${(r.gold - S.gold).toLocaleString()} more gold`] : []), ...Object.entries(r.need).filter(([id, k]) => craftHave(id) < k * n).map(([id, k]) => `${k * n - craftHave(id)} more ${itemName(id).toLowerCase()}`)].join(', ');
  const gold = r.gold ? `<div class="jmat ${S.gold >= r.gold ? 'ok' : 'lack'}"><span class="mi"><img src="${ASSETS.ui_hud_coin || ''}" alt=""></span><span>Gold</span><b>${Math.min(S.gold, 999999).toLocaleString()} / ${r.gold.toLocaleString()}</b></div>` : '';
  const body = `<div class="jrhead"><span class="pic"><img src="${ASSETS[itemIcon(r.out)]}" alt=""></span><div><small>${it.desc || ''}</small>${own ? `<small class="dim">You have ${own}.</small>` : ''}</div></div>
    <p class="jp dim">${r.site ? "Built on your farm: you choose the spot, and it's ready the next morning." : r.smith ? "Made at Bram's anvil, inside his smithy." : 'Made here in your journal, anywhere.'}${storeOn() ? ' Counts your chests too.' : ''}</p>
    <h3 class="jh3">Materials</h3>${gold}${mats}
    ${m > 1 ? `<div class="jqty"><span>How many</span><button class="jpm" data-a="qty" data-d="-1" ${n > 1 ? '' : 'disabled'} aria-label="Fewer">−</button><b>${n}</b><button class="jpm" data-a="qty" data-d="1" ${n < m ? '' : 'disabled'} aria-label="More">+</button><button class="jbtn sm" data-a="qty" data-d="max">Max ${m}</button></div>` : ''}`;
  jSheet(it.name + (r.n > 1 ? ' ×' + r.n : ''), body, craftCan(r, n) ? `<button class="jbtn go wide" data-a="make">${r.site ? 'Choose a spot' : `Craft ${n}`}</button>` : `<button class="jbtn wide" disabled>Need ${lack}</button>`, { cls: 'rec', re: () => recSheet(st) }); }

// ================= Map =================
const MAPGLYPH = { // tiny pixel symbols, 9×9, drawn once
  house: ['....R....', '...RRR...', '..RRRRR..', '.RRRRRRR.', '..WWWWW..', '..WDWWW..', '..WDWLW..', '..WDWWW..', '.........'], gate: ['..GGGGG..', '.GGgggGG.', 'GGg...gGG', 'Gg.....gG', 'B.......B', 'B.......B', 'B.......B', 'B.......B', '.........'],
  town: ['.F.......', '.FYYY....', '.FYYYY...', '.FYYY....', '.F.......', '.F.......', 'BBBBBBB..', '.........', '.........'], camp: ['....T....', '...TTT...', '..TTDTT..', '.TTTDTTT.', 'TTTTDTTTT', '.........', '.........', '.........', '.........'],
  wild: ['.K.....K.', 'KKK...KKK', '.K.....K.', '..K...K..', '...K.K...', '....K....', '...K.K...', '..K...K..', '.K.....K.'], me: ['...RRR...', '..RRRRR..', '.RRWWWRR.', '.RRWWWRR.', '..RRRRR..', '...RRR...', '....R....', '.........', '.........'],
  mon: ['.........', '..B...B..', '..BBBBB..', '.BBWBWBB.', '.BBBBBBB.', '..BBBBB..', '...B.B...', '.........', '.........'],
  clinic: ['.........', '...ggg...', '...gGg...', '.gggGggg.', '.gGGGGGg.', '.gggGggg.', '...gGg...', '...ggg...', '.........'],
  ranch: ['.........', '.R.R.R.R.', '.R.R.R.R.', '.........', '..RRRRR..', '.RRRRRRR.', '.RRRRRRR.', '..RR.RR..', '.........'],
  workshop: ['.........', '.AAAAA...', '.AAAAAT..', '.....T...', '....T....', '...T.....', '..T......', '.T.......', '.........'],
  // the Rootwood's rooms on the run map (7 Dec 2026)
  rw_clearing: ['...ggg...', '..ggggg..', '.ggGggGg.', '.gggGggg.', '..ggggg..', '....N....', '....N....', '...NNN...', '.........'],
  rw_logs: ['.........', '.........', 'NNNNNNTT.', 'NNNNNNTT.', '.........', '.NNNNNNTT', '.NNNNNNTT', '.........', '.........'],
  rw_pond: ['.........', '..UUUUU..', '.UULUUUU.', 'UUUUUULUU', 'UULUUUUUU', '.UUUUUUU.', '..UUUUU..', '.........', '.........'],
  rw_rocky: ['.........', '..SS.....', '.SSSS....', '.SSSS.SS.', 'SSSSSSSSS', 'SSSSSSSSS', '.........', '.........', '.........'],
  rw_ruins: ['.SS......', '.SS..SS..', '.SS..SS..', '.SS..SS..', '.SS..SS..', '.SS..SS..', 'SSSSSSSSS', '.........', '.........'],
  rw_crossroads: ['....N....', '.TTTTTT..', '.TTTTTTT.', '....N....', '..TTTTTT.', '.TTTTTT..', '....N....', '....N....', '...NNN...'],
  rw_roots: ['..NNNNN..', '.NN...NN.', 'NN.....NN', 'N.......N', 'N.......N', 'N.......N', 'NN.....NN', '.........', '.........'],
  rw_guardian: ['.........', 'Y...Y...Y', 'YY.YYY.YY', 'YYYYYYYYY', 'YRYYRYYRY', 'YYYYYYYYY', '.........', '.........', '.........'],
  rw_treasure: ['.........', '.NNNNNNN.', 'NNNNYNNNN', 'YYYYYYYYY', 'NNNNYNNNN', 'NNNNNNNNN', 'NNNNNNNNN', '.........', '.........'],
  rw_trader: ['...NN....', '....N....', '..TTTTT..', '.TTTTTTT.', 'TTTYYYTTT', 'TTTYTTTTT', 'TTTYYYTTT', '.TTTTTTT.', '.........'],
  rw_trainer: ['.F.......', '.FRRRR...', '.FRRRRRR.', '.FRRRR...', '.F.......', '.F.......', '.F.......', 'FFF......', '.........'],
  rw_cursed: ['....P....', '...PPP...', '..PPpPP..', '..PpppP..', '...PPP...', '..SSSSS..', '.SSSSSSS.', '.........', '.........'],
  rw_shrine: ['....Y....', '...YgY...', '..YgggY..', '..YgggY..', '...YYY...', '..SSSSS..', '.SSSSSSS.', '.........', '.........'],
  rw_puzzle: ['.........', '.SSS.YYY.', '.SSS.YYY.', '.SSS.YYY.', '.........', '.YYY.SSS.', '.YYY.SSS.', '.YYY.SSS.', '.........'],
  rw_trap: ['.........', '.N.N.N.N.', 'NNNNNNNNN', '.........', '.N.N.N.N.', 'NNNNNNNNN', '.........', '..SSSSS..', '.........'],
  rw_waystone: ['...SSS...', '..SSSSS..', '..SSUSS..', '..SUUUS..', '..SSUSS..', '..SSSSS..', '.SSSSSSS.', '.........', '.........'],
  board: ['.........', '.NNNNNNN.', '.NWWWWWN.', '.NWWYWWN.', '.NWWWWWN.', '.NNNNNNN.', '..N...N..', '..N...N..', '.........'],
  smithy: ['......Y..', '.....Y.Y.', 'AAAAAAA..', '.AAAAAAAA', '..AAAAA..', '...AAA...', '..AAAAA..', '.AAAAAAA.', '.........'] };
const MAPCOL = { N: '#8A5A3A', S: '#8C8A9A', U: '#4E86C6', P: '#7E5AA8', p: '#C7A6E8', A: '#6C6E85', R: '#A34E46', W: '#F2E6CA', D: '#5C4A44', L: '#659DA7', G: '#4F7A5C', g: '#9BC246', B: '#3A3A50', F: '#3A3A50', Y: '#F2B22B', T: '#C6A46A', K: '#A34E46', '.': null };
const glyph = (() => { const C = {}; return k => { if (C[k]) return C[k]; const g = MAPGLYPH[k], c = document.createElement('canvas'); c.width = 11; c.height = 11; const x = c.getContext('2d');
  for (let y = 0; y < 9; y++) for (let i = 0; i < 9; i++) { const col = MAPCOL[g[y][i]]; if (col) { x.fillStyle = '#3A3A50'; x.fillRect(i, y, 3, 3); } }
  for (let y = 0; y < 9; y++) for (let i = 0; i < 9; i++) { const col = MAPCOL[g[y][i]]; if (col) { x.fillStyle = col; x.fillRect(i + 1, y + 1, 1, 1); } }
  return C[k] = c.toDataURL(); }; })();
// a place's marker: the pack's pictures where there is one (art/ui_bloomui), else the little drawn glyph
const MK_BU = { house: 'farm', gate: 'rootgate', camp: 'camp', smithy: 'smithy', me: 'pin', mon: 'paw' };
const mkPic = g => MK_BU[g] && ASSETS['bu_icon_' + MK_BU[g]] ? `<img class="bu" src="${ASSETS['bu_icon_' + MK_BU[g]]}" alt="">` : `<img src="${glyph(g)}" alt="">`;
const mapPlaces = () => [['Your farm', HOUSE.x + 4, HOUSE.y + 4, 'house'], ['The Rootgate', ROOTGATE.door[0] + .5, ROOTGATE.y + 1, 'gate'], ['Town ground', (TOWN.x0 + TOWN.x1) / 2, TOWN.y0 + 3, 'town']   /* at the top of the ground, clear of the buildings */,
  ["Hollis's camp", STAND.x + 1.5, STAND.y + 2, 'camp'],
  ...(boardOn() && boardSpot() ? [['Notice board', boardSpot()[0] + 1, boardSpot()[1] + 1.5, 'board']] : []),
  ...Object.values(S.res || {}).filter(r => r && r.x != null && TOWN_B[r.b]).map(r => { const B = TOWN_B[r.b]; return [B.name + (r.state === 'resident' ? '' : ' (being built)'), r.x + B.door + .5, r.y + B.h - 1, B.glyph || 'smithy']; })];   /* the town's buildings, as they go up */
JP.map = {
  render(st) { const inRun = S.run && window.scene && scene.scene.key === 'rootwood';
    if (inRun) return rwMapRender();
    const PL = mapPlaces(), P = 3, img = J.mapImg || (J.mapImg = drawValley()), inside = !scene || scene.scene.key !== 'farm';
    const shopR = inside && scene && scene.scene.key === 'shop' && resRec(scene.shopId), shopB = shopR && TOWN_B[shopR.b];
    const me = shopB ? [shopR.x + shopB.door + .5, shopR.y + shopB.h + .5] : inside ? [DOOR.x + .5, DOOR.y + 1.5] : [scene.p.x / T, scene.p.y / T], mon = !inside && scene.mon && S.named && !S.mon.job ? [scene.mon.x / T, scene.mon.y / T] : null; st.me = me;
    const marks = [...PL.map(([n, x, y, g], i) => ({ n, x, y, g, i })), ...(mon ? [{ n: S.mon.name, x: mon[0], y: mon[1], g: 'mon', who: 1 }] : []), { n: (S.hero && S.hero.name) || 'You', x: me[0], y: me[1], g: 'me', who: 1 }];
    st.marks = marks; st.PL = PL;
    const places = PL.map(([n, , , g], i) => `<button class="jplace" data-a="go" data-i="${i}">${mkPic(g)}${n}</button>`).join('');
    return { title: 'The valley', sub: shopB ? `You are in ${shopB.name}` : inside ? 'You are indoors' : 'Map', cls: 'map', sum: J.tall ? '' : `<div class="jplist">${places}</div>`,
      main: `<div class="jvp mapvp"><div class="jworld" style="width:${W * P}px;height:${H * P}px"><img class="mimg" src="${img}" style="width:${W * P}px;height:${H * P}px" alt="Map of the valley"></div><div class="mlay"></div>
        <div class="jfloat"><button class="jicon" data-a="mz" data-z="1" aria-label="Zoom in">${SVGI.plus}</button><button class="jicon" data-a="mz" data-z="-1" aria-label="Zoom out">${SVGI.minus}</button><button class="jicon go" data-a="me" aria-label="Find me">${SVGI.target}</button><button class="jicon" data-a="mreset" aria-label="Reset view">${SVGI.reset}</button></div>
        ${J.tall ? `<div class="jdrawer${st.open ? ' open' : ''}"><button class="jdh" data-a="drawer" aria-expanded="${!!st.open}"><b>Places</b><small>${st.open ? 'tap to close' : 'tap to expand'}</small>${st.open ? SVGI.down : SVGI.up}</button>${st.open ? `<div class="jplist">${places}</div>` : ''}</div>` : ''}</div>` }; },
  after(st) { const vp = $('jb').querySelector('.mapvp'); if (!vp) return; const w = vp.querySelector('.jworld'), lay = vp.querySelector('.mlay'), P = 3;
    const fit = () => Math.min(vp.clientWidth / (W * P), vp.clientHeight / (H * P)), cover = () => Math.max(vp.clientWidth / (W * P), vp.clientHeight / (H * P));
    if (!st.cam) st.cam = { x: st.me[0] * P, y: st.me[1] * P, z: Math.max(cover(), 1.6) };
    lay.innerHTML = st.marks.map((m, i) => `<span class="mk ${m.who ? 'who' : ''} ${m.g}" data-m="${i}">${mkPic(m.g)}${m.who ? '' : `<em>${m.n.replace(/ · .*/, '')}</em>`}</span>`).join('');
    const apply = () => { const z = st.cam.z, hw = vp.clientWidth / 2 / z, hh = vp.clientHeight / 2 / z;   // keep the map filling the view when it's bigger than it
      st.cam.x = W * P > hw * 2 ? jClamp(st.cam.x, hw, W * P - hw) : W * P / 2; st.cam.y = H * P > hh * 2 ? jClamp(st.cam.y, hh, H * P - hh) : H * P / 2; const ox = vp.clientWidth / 2 - st.cam.x * z, oy = vp.clientHeight / 2 - st.cam.y * z;
      w.style.transform = `translate(${ox}px,${oy}px) scale(${z})`;
      lay.querySelectorAll('.mk').forEach(el => { const m = st.marks[+el.dataset.m]; el.style.transform = `translate(${ox + m.x * P * z}px,${oy + m.y * P * z}px)`; el.classList.toggle('far', z < 1.1 && !m.who && m.g === 'wild'); }); };
    J.mapApply = apply; J.mapFit = fit; apply(); jPanZoom(vp, st.cam, apply, [fit() * .9, 6]); },
  resize(st) { if (J.mapApply) J.mapApply(); },
  act(a, el, st) { const P = 3;
    if (a === 'mz') { st.cam.z = jClamp(st.cam.z * (+el.dataset.z > 0 ? 1.4 : 1 / 1.4), J.mapFit() * .9, 6); return J.mapApply(); }
    if (a === 'me') { st.cam.x = st.me[0] * P; st.cam.y = st.me[1] * P; st.cam.z = Math.max(st.cam.z, 2); return J.mapApply(); }
    if (a === 'mreset') { st.cam.x = W * P / 2; st.cam.y = H * P / 2; st.cam.z = J.mapFit(); return J.mapApply(); }   // the whole valley
    if (a === 'drawer') { st.open = !st.open; return J.draw(); }
    if (a === 'go') { const p = st.PL[+el.dataset.i]; st.cam.x = p[1] * P; st.cam.y = p[2] * P; st.cam.z = Math.max(st.cam.z, 2); if (J.tall) { st.open = false; J.draw(); } return J.mapApply(); } },
};
// the Rootwood's run map (redrawn 7 Dec 2026, the developer: "improve the expedition map it looks horrible"): a parchment trail map. Each room
// is a medallion with a pixel picture of its kind (MAPGLYPH rw_<kind>), named underneath once you've been in; a room you haven't entered
// is a faded "?"; trails are dotted ink curves, the one you've walked solid red; the Rootgate is where you came in and the Chief's crown
// waits at the far end. Upright the trail climbs from the bottom; sideways it runs left to right.
const RW_MAP_EXTRA = { treasure: 'rw_treasure', trader: 'rw_trader', trainer: 'rw_trainer', cursed: 'rw_cursed' };
function rwMapRender() { const R = S.run, G = R.graph, N = G.nodes, here = rwNode(R), seen = new Set(R.path || [here.id]), inAlc = !!(window.scene && scene.room && scene.room.alcove);
  const ids = Object.keys(N), wide = innerWidth > innerHeight, maxD = Math.max(...ids.map(id => N[id].d));
  const step = wide ? 92 : 64, W = wide ? 96 + maxD * step : 340, H = wide ? 236 : 104 + maxD * step;
  const X = n => wide ? 62 + n.d * step - step / 2 : 46 + n.col * (W - 92), Y = n => wide ? 40 + n.col * (H - 96) : H - 58 - n.d * step + step / 2;
  const gate = wide ? [30, H / 2 - 6] : [W / 2, H - 34];
  const short = k => (RW_KIND_NAME[k] || k).replace(/^An? /, '').replace(/^The /, '').replace(/^./, c => c.toUpperCase());
  const img = (k, x, y, sz) => `<image href="${glyph(k)}" x="${x - sz / 2}" y="${y - sz / 2}" width="${sz}" height="${sz}" class="jmpx"/>`;
  const curve = (x1, y1, x2, y2) => wide ? `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}` : `M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`;
  let o = `<defs><radialGradient id="jmpg" cx="50%" cy="50%" r="75%"><stop offset="60%" stop-color="#F3E7C6"/><stop offset="100%" stop-color="#D9C08E"/></radialGradient>
    <filter id="jmpr"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .2  0 0 0 .09 0"/></filter></defs>
    <rect width="${W}" height="${H}" rx="10" fill="url(#jmpg)"/><rect width="${W}" height="${H}" rx="10" filter="url(#jmpr)"/><rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="7" class="jmpf"/>`;
  // depth marks down the side (upright) or along the bottom (sideways)
  for (let d = 1; d <= maxD; d++) o += wide ? `<text x="${62 + d * step - step / 2}" y="${H - 10}" class="jmpd">${d === maxD ? 'Chief' : 'Depth ' + d}</text>` : `<text x="12" y="${H - 58 - d * step + step / 2 + 3}" class="jmpd" style="text-anchor:start">${d}</text>`;
  // trails: the Rootgate to the first room, then every passage
  const first = ids.map(id => N[id]).filter(n => n.d === 1);
  for (const n of first) o += `<path d="${curve(gate[0], gate[1], X(n), Y(n))}" class="jmpt on"/>`;
  for (const id of ids) for (const t of N[id].to) { const a = N[id], b = N[t], went = seen.has(id) && seen.has(t);
    o += `<path d="${curve(X(a), Y(a), X(b), Y(b))}" class="jmpt${went ? ' on' : ''}"/>`; }
  o += `<g>${img('gate', gate[0], gate[1], 20)}<text x="${gate[0]}" y="${gate[1] + (wide ? 22 : 20)}" class="jmpn">Rootgate</text></g>`;
  // rooms
  for (const id of ids) { const n = N[id], st = R.rooms[id] || {}, vis = seen.has(id) || sk('cartographer') > 0 || (n.ev === 'treasure' && sk('hidden_paths') > 0), cur = id === here.id, x = X(n), y = Y(n), boss = n.kind === 'guardian', r = boss ? 17 : 14;
    const tags = []; if (vis) {
      const event = st.discovery;
      if (event && RW_DISCOVERY[event.kind] && (event.state==='waiting' || event.state==='prize' || (cur && window.scene?.discovery?.mode)))
        tags.push(event.state==='prize' ? 'Reward' : RW_DISCOVERY[event.kind][1]);
      if (RW_EXTRACT.includes(n.d) && !R.tut) tags.push('Waystone'); if (n.shrine) tags.push({ trader: 'Trader', cursed: 'Cursed shrine' }[n.alc] || 'Shrine'); if (n.ev === 'treasure') tags.push(st.chest ? 'Opened' : 'Treasure'); if (n.ev === 'trainer') tags.push('Trainer'); if (n.kind === 'puzzle') tags.push('Puzzle'); if (n.kind === 'trap') tags.push('Traps'); if (n.field && (st.field || st.cleared)) tags.push(st.cache ? 'Secret found' : 'Secret'); if (n.creature) tags.push(n.creature.done ? 'Freed' : 'Rescue'); if (n.dead) tags.push('Dead end'); if (n.flav && st.cleared) tags.push(RW_FLAV[n.flav].name); }
    const pic = boss ? 'rw_guardian' : RW_MAP_EXTRA[n.ev] && vis ? RW_MAP_EXTRA[n.ev] : MAPGLYPH['rw_' + n.kind] ? 'rw_' + n.kind : MAPGLYPH[n.kind] ? n.kind : 'rw_clearing';
    o += `<g class="jmpr${vis || boss ? ' vis' : ''}${cur ? ' cur' : ''}${st.cleared ? ' done' : ''}">`;
    if (cur) o += `<circle cx="${x}" cy="${y}" r="${r + 5}" class="jmpy"/>`;
    o += `<circle cx="${x}" cy="${y}" r="${r}" class="jmpm"/>`;
    o += vis || boss ? img(pic, x, y, boss ? 24 : 20) : `<text x="${x}" y="${y + 5}" class="jmpq">?</text>`;
    if (st.cleared && !cur) o += `<g transform="translate(${x + r - 3} ${y - r + 3})"><circle r="5.5" class="jmpk"/><path d="M-2.6 0l1.8 1.9 3.4-3.8" class="jmpc"/></g>`;
    const lab = boss ? (rwRegK()==='hollows' ? 'Bog Mother' : 'The Chief') : vis ? short(n.kind) : '';
    if (lab) o += `<text x="${x}" y="${y + r + 11}" class="jmpn">${lab}</text>`;
    if (tags.length) o += `<text x="${x}" y="${y + r + 20}" class="jmpg">${tags.slice(0, 2).join(' · ')}</text>`;
    if (cur) o += `<g transform="translate(${x} ${y - r - 12})"><path d="M0 9L-6 0A6 6 0 1 1 6 0Z" class="jmpp"/><circle cy="-1" r="2.3" fill="#F3E7C6"/></g><text x="${x + r + 8}" y="${y - r - 4}" class="jmpu" style="text-anchor:start">${inAlc ? 'You (side path)' : 'You'}</text>`;
    o += `</g>`; }
  const found = seen.size, clr = [...seen].filter(id => (R.rooms[id] || {}).cleared).length;
  return { title: 'The Rootwood', sub: `Depth ${R.depth} of ${RW_DEPTHS}`, main: `<div class="jmap jmapp"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of the Rootwood">${o}</svg></div><p class="jhint">${found} room${found === 1 ? '' : 's'} found, ${clr} cleared. A room shows what it holds once you've been inside. A dead end means walking back the way you came.</p>` };
}

// ================= Settings =================
JP.set = {
  render(st) { const fine = matchMedia('(pointer:fine)').matches, f = slotInfo(SLOT), when = S.savedAt ? new Date(S.savedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
    const btn = (a, label, cls = '') => `<button class="jbtn sm ${cls}" data-a="${a}">${label}</button>`;
    let main = '';
    if (st.t === 'game') main = `<h3 class="jh3">Your game</h3>
      ${jRow(SVGI.save, 'Save now', `Slot ${SLOT + 1} · Day ${S.day} · Level ${S.hero.lv}${when ? ' · saved ' + when : ''}. It also saves as you play and each night.`, btn('save', 'Save', 'go'))}
      ${jRow(SVGI.slots, 'Save slots', 'Three separate games on this device.', btn('slots', 'Open'))}
      ${jRow(SVGI.cloud, 'Back up save', 'Copy this game to a file or text you can keep.', btn('backup', 'Back up'))}
      ${jRow(SVGI.restore, 'Restore save', 'Replace this slot with a backup.', btn('restore', 'Restore'))}
      ${jRow(SVGI.home, 'Main menu', 'Save and go back to the title screen.', btn('menu', 'Go'))}
      ${jRow(SVGI.trash, 'Start over', `Wipes slot ${SLOT + 1} for good.`, btn('wipe', 'Start over', 'danger'))}
      <h3 class="jh3">Developer</h3>${jRow('', 'Unlimited materials', 'Testing only: endless wood, stone, fiber and money, and every skill point.', jTog('free', S.freeMats))}`;
    if (st.t === 'ctl') { const h = opts.hud || hudDef();
      main = `<h3 class="jh3">Movement</h3>${jRow('', 'Joystick', 'Walk with the joystick. Drag attack to aim. Tap to strike or hold and release for a heavy attack.', '')}
      <h3 class="jh3">Combat</h3>
      <p class="jp">Equip a shield and hold the shield button or F to block 60% of a direct hit. Raise it just before impact to parry, then land a weapon hit within 1.5 seconds for 50% more damage.</p>
      <p class="jp">Standard controller · Left stick or D-pad to move, right stick to aim, A or X to use or attack, B to dodge, LB to guard, Y to heal and triggers to cycle slots.</p>
      <h3 class="jh3">Touch controls</h3>
      <div class="jslide"><span>Opacity</span><input type="range" min="35" max="100" step="5" value="${Math.round((opts.ctlOp || 1) * 100)}" data-in="cop" aria-label="Control opacity"><b>${Math.round((opts.ctlOp || 1) * 100)}%</b></div>
      ${jRow(SVGI.frame, 'Customise the HUD', 'Move, resize, hide or show every part of the screen: joystick, action and dodge buttons, skills, hotbar, clock, quest box. Portrait and landscape are set separately.', btn('hud', 'Customise'))}
      ${jRow(SVGI.reset, 'Reset layout', 'Put the controls back where they started.', btn('hudreset', 'Reset'))}
      ${fine ? `<details class="jdet"><summary>Keyboard</summary><p class="jp">WASD or arrows to walk · Space or E to use · J attack · K or Shift dodge · F guard · 1–0 hotbar · Tab the journal · I the inventory · M the map · Esc closes menus</p></details><details class="jdet"><summary>Mouse</summary><p class="jp">With a weapon, the cursor aims: left click to attack (hold to charge a heavy blow), right click to dodge · Holding a tool or seeds, left click turns you towards the cursor and uses it · Wheel changes the hotbar slot</p></details>` : ''}`; }
    if (st.t === 'disp') main = `<h3 class="jh3">Motion</h3>${jRow('', 'Reduce motion', 'Calmer menus and scenery, fewer flashes and no camera shake.', jTog('rm', opts.reduceMotion))}
      ${jRow('', 'Screen shake', 'The camera shakes on big hits.', jTog('shake', !opts.noShake))}
      ${jRow('', 'Visual effects', 'Tap to cycle detail. Busy scenes automatically use fewer particles.', '<button class="jbtn" data-a="effects">'+({low:'Low',medium:'Medium',high:'High'}[opts.effects]||'High')+'</button>')}
      <h3 class="jh3">Sound</h3>${[['vall', 'Volume', 'all'], ['vsfx', 'Sound effects', 'sfx'], ['vmus', 'Music', 'mus']].map(([k, n, f]) => { const v = Math.round(((opts.vol || {})[f] ?? (f === 'mus' ? .5 : .8)) * 100);
        return `<div class="jslide"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${v}" data-in="${k}" aria-label="${n}"><b>${v}%</b></div>`; }).join('')}
      <p class="jhint">On iPhone, if you hear nothing, check the silent switch on the side of the phone.</p>`;
    if (st.t === 'help') main = `${jRow(SVGI.book, 'How to play', 'The basics, any time you need them.', btn('help', 'Open'))}
      ${jRow(SVGI.keys, 'Controls', 'What each button does.', btn('ctlhelp', 'Open'))}
      ${jRow(SVGI.info, 'About the game', `Version ${BUILD}`, btn('about', 'Open'))}
      ${jRow(SVGI.star, 'Credits', 'The artists and tools behind the game.', btn('credits', 'Open'))}
      ${(() => { let e = null; try { e = JSON.parse(localStorage.getItem('btbErr') || 'null'); } catch (_) {} return e ? `<h3 class="jh3">Last problem</h3><p class="jp" style="font-size:12px;word-break:break-word;user-select:text;-webkit-user-select:text">${e.at.slice(0, 16).replace('T', ' ')} · ${e.scene || ''}${e.room ? ' · room ' + e.room : ''}<br><b>${e.msg.replace(/</g, '&lt;')}</b><br>${e.where.replace(/</g, '&lt;')}</p>` : ''; })()}`;   /* a caught mistake, to screenshot for Claude */
    return { title: 'Settings', tabs: [['game', 'Game'], ['ctl', 'Controls'], ['disp', 'Display'], ['help', 'Help']], tab: st.t, main }; },
  tab(st, t) { st.t = t; },
  input(k, el, st) { const v = +el.value / 100, b = el.parentElement.querySelector('b'); if (b) b.textContent = el.value + '%';
    if (k === 'csize') { opts.hud = opts.hud || hudDef(); opts.hud.s = v; applyHud(); }
    if (k === 'cop') { opts.ctlOp = v; document.body.style.setProperty('--ctlop', v); }
    if (k === 'vall' || k === 'vsfx' || k === 'vmus') { opts.vol = Object.assign({ all: .8, sfx: .8, mus: .5 }, opts.vol || {}, { [k.slice(1)]: v }); SND.level(); if (k !== 'vmus') sfx('get'); }
    clearTimeout(J.optT); J.optT = setTimeout(saveOpts, 300); },
  act(a, el, st) { const later = f => J.close(f);
    if (a === 'save') { save(); let ok = false; try { const back = JSON.parse(localStorage.getItem(SAVE) || 'null'); ok = !!back && back.savedAt === S.savedAt; } catch (e) {}   // read it back, so "saved" is only said when it really was
      J.draw(); return ok ? jSheet('Game saved', `<p class="jp"><b>Slot ${SLOT + 1}</b> · Day ${S.day}, ${timeStr()} · Level ${S.hero.lv} · ${S.gold}g</p><p class="jp dim">Your game is saved on this device. It also saves by itself as you play and every night.</p>`, `<button class="jbtn go" data-a="sheetx">OK</button>`)
        : jSheet("Couldn't save", `<p class="jp">The game could not be saved on this device. Its storage may be full, or private browsing may be blocking it.</p><p class="jp dim">Use "Back up" below to keep a copy of your game.</p>`, `<button class="jbtn" data-a="sheetx">OK</button>`); }
    if (a === 'slots') return later(openSlots);
    if (a === 'backup') return later(backupSave);
    if (a === 'restore') return jConfirm('Restore a backup?', `The backup will <b>replace everything in slot ${SLOT + 1}</b>. Your other slots are untouched.`, 'Choose backup', () => later(restoreSave), { danger: true });
    if (a === 'menu') return jConfirm('Go to the main menu?', 'Your game is saved first.', 'Main menu', () => { save(); try { sessionStorage.removeItem('fmNoTitle'); } catch (e) {} location.replace(location.pathname + location.search); });
    if (a === 'wipe') return jConfirm('Start over?', `This wipes <b>slot ${SLOT + 1}</b> for good: farm, Bloombeasts, items, everything. Your other slots are untouched. This can't be undone.`, 'Wipe and start over', () => { saveOff = true; localStorage.removeItem(SAVE); location.reload(); }, { danger: true });
    if (a === 'free') {   /* turning it on remembers your real gold (S.freeGold0, a new save field); turning it off gives that back. A save that turned it on before this was kept goes back to the starting 500g */
      S.freeMats = !S.freeMats; let note = 'Unlimited wood, stone, fiber and money';
      if (S.freeMats) S.freeGold0 = S.gold;
      else { const had = typeof S.freeGold0 === 'number'; S.gold = had ? S.freeGold0 : 500; delete S.freeGold0; note = `Back to normal: ${S.gold.toLocaleString()}g${had ? '' : ' (your gold from before was not recorded, so you have the starting purse)'}`; }
      save(); ui(); toast(note, 3200); return J.draw(); }
    if (a === 'auto') { opts.autoTool = !opts.autoTool; saveOpts(); return J.draw(); }
    if (a === 'effects') { opts.effects = ({low:'medium',medium:'high',high:'low'})[opts.effects] || 'low'; saveOpts(); return J.draw(); }
    if (a === 'rm') { opts.reduceMotion = !opts.reduceMotion; saveOpts(); return J.draw(); }
    if (a === 'shake') { opts.noShake = !opts.noShake; saveOpts(); return J.draw(); }
    if (a === 'hud') return later(() => hudEdit(true));
    if (a === 'hudreset') { opts.hud = null; opts.hud2 = null; opts.ctlOp = 1; document.body.style.setProperty('--ctlop', 1); applyHud(); saveOpts(); toast('Controls reset', 1000); return J.draw(); }
    if (a === 'help') return later(info);
    if (a === 'ctlhelp') return jSheet('Controls', `<p class="jp"><b>Joystick</b> (bottom left): walk. Push further to run.</p><p class="jp"><b>Round button</b> (bottom right): use what you hold: dig, water, chop, attack. Hold it to keep going.</p><p class="jp"><b>Aiming:</b> attacks go the way you're moving. Press and drag the attack button to aim without moving.</p><p class="jp"><b>Dodge</b> (appears in a fight): dive the way you're pushing.</p><p class="jp"><b>Hotbar</b> (bottom): tap a slot to hold it. The bag button opens your inventory; the book opens this journal.</p>`);
    if (a === 'about') return jSheet('About the game', `<p class="jp"><b>Beneath the Bloom</b></p><p class="jp">Version ${BUILD}. Saves stay on this device, in this browser.</p><p class="jp dim">Made with Phaser. Code written with Claude; some art made with ChatGPT image generation and edited for the game.</p>`);
    if (a === 'credits') return jSheet('Credits', `<p class="jp"><b>Farm, characters, townsfolk and generator art</b><br>Modern Farm, Modern Interiors and Serene Village by LimeZu (limezu.itch.io)</p><p class="jp"><b>Forest, plants, rocks and trees</b><br>Pixel Crawler by Anokolisa (anokolisa.itch.io)</p><p class="jp"><b>Goblins, orcs and knights</b><br>Cute Fantasy Characters by Kenmi (kenmi-art.itch.io)</p><p class="jp"><b>Forest animals</b><br>Minifolks by LYASeeK</p><p class="jp"><b>Swamp monsters</b><br>Swamp Monsters pack by Ranitaya Studio.</p><p class="jp"><b>Slimes</b><br>ASSET v1.0 monster pack</p><p class="jp"><b>Tool icons</b><br>Free 16×16 item icon pack</p><p class="jp"><b>Found weapons</b><br>16x16 Weapon RPG Icons by Shade (merchant-shade.itch.io, CC0)</p><p class="jp"><b>Guardian armour</b><br>Armor and Accessory pack by IvoryRed (ivoryred.itch.io, CC BY 4.0)</p><p class="jp"><b>Engine and font</b><br>Phaser (MIT) · Lora</p>`);
    if (a === 'cfm') { const f = J.confirm; J.confirm = null; jSheetClose(true); if (f) f(); } },
};
// the controls' opacity setting
document.body.style.setProperty('--ctlop', opts.ctlOp || 1);
function heroMenu() { openJournal('you'); }
function monMenu() { openParty(); }
function openCraft() { openJournal('craft'); }
function openMap() { openJournal('map'); }
function openSettings() { openJournal('set'); }
