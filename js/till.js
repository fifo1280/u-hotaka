// v10.26: the till's screen. game.js keeps the rules (what is rung up, change, card phases); this file only draws and animates.
import { MENU, VARIANT_CS, itemPrice, itemLabel } from './dialogue.js';
import { FACE } from './characters.js';

const $ = id => document.getElementById(id);
const okey = o => o.type + '|' + o.v;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const euro = v => v.toFixed(2).replace('.', ',') + ' €';
const plain = o => itemLabel(o).replace(/<[^>]+>/g, '');
const ic = n => `<svg class="ic"><use href="#i-${n}"/></svg>`;

// ---- own pictures (tools/blender/icons.py → assets/ui/till.webp, 4 × 4) ----
const SHEET = ['churros|none', 'churros|cokolada', 'churros|bila', 'churros|nutella', 'churros|oreo', 'churros|karamel', 'poffertjes|cukr', 'poffertjes|nutella', 'poffertjes|jahody', 'apfelkrapfen|skorice', 'kakao|none', 'cash', 'card', 'phone'];
const pic = (k, cls = '') => { const i = Math.max(0, SHEET.indexOf(k)); return `<i class="fi ${cls}" style="background-position:${(i % 4) / 3 * 100}% ${(i >> 2) / 3 * 100}%"></i>`; };
export const foodIco = (o, cls) => pic(SHEET.includes(okey(o)) ? okey(o) : SHEET.find(k => k.startsWith(o.type + '|')), cls);
export const payIco = (k, cls) => pic(k, cls);
const FL = { de: '<path fill="#17130f" d="M0 0h24v16H0z"/><path fill="#d3202c" d="M0 5.3h24V16H0z"/><path fill="#f5c02c" d="M0 10.7h24V16H0z"/>', pl: '<path fill="#fff" d="M0 0h24v16H0z"/><path fill="#d3203f" d="M0 8h24v8H0z"/>',
  cs: '<path fill="#fff" d="M0 0h24v16H0z"/><path fill="#d3202c" d="M0 8h24v8H0z"/><path fill="#1d4a8c" d="M0 0l12 8-12 8z"/>',
  en: '<path fill="#1d3a7c" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="3.2" d="M0 0l24 16M24 0L0 16"/><path stroke="#cf2034" stroke-width="1.3" d="M0 0l24 16M24 0L0 16"/><path stroke="#fff" stroke-width="5.2" d="M12 0v16M0 8h24"/><path stroke="#cf2034" stroke-width="3" d="M12 0v16M0 8h24"/>' };
export const flagIco = l => FL[l] ? `<svg class="flag" viewBox="0 0 24 16" aria-label="${l}">${FL[l]}</svg>` : '';

// ---- money ----
const NOTE = { 5: ['#c3ccc6', '#8d9b93', '#39463f'], 10: ['#eda28f', '#cf6a58', '#5e1f18'], 20: ['#a3bfe9', '#6488cc', '#1c3263'], 50: ['#f6c98a', '#e2944a', '#663509'], 100: ['#a9dbb4', '#5fae78', '#164a2a'] };
const noteFace = v => { const [a, b, k] = NOTE[v], id = 'ng' + v, stars = Array.from({ length: 9 }, (_, i) => { const t = -2.5 + i * .42; return `<circle cx="${(64 + 25 * Math.cos(t)).toFixed(1)}" cy="${(44 + 25 * Math.sin(t)).toFixed(1)}" r="1.7" fill="#fff" opacity=".85"/>`; }).join('');
  return `<svg viewBox="0 0 160 84"><defs><linearGradient id="${id}" x2="1" y2=".6"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="160" height="84" rx="6" fill="url(#${id})"/><path d="M0 62Q40 44 80 60T160 50V78a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6z" fill="#fff" opacity=".2"/>
  ${stars}<g fill="none" stroke="${k}" opacity=".5"><path stroke-width="2.4" d="M84 72V38a17 17 0 0 1 34 0v34M91 72V39a10 10 0 0 1 20 0v33M79 72h44"/><path stroke-width="1.6" d="M84 38h7M111 38h7"/></g>
  <rect x="136" width="13" height="84" fill="#fff" opacity=".42"/><path d="M142.5 12v60" stroke="${k}" stroke-dasharray="3 4" opacity=".45"/><text x="10" y="35" font-size="33" font-weight="850" fill="${k}">${v}</text><text x="11" y="74" font-size="13" font-weight="800" fill="${k}" opacity=".8">EURO</text></svg>`; };
const coinFace = v => { const bi = v >= 1, cu = v < .1, G = ['#ffe9a3', '#d9a83a', '#8a6414'], S = ['#f6f7f8', '#b9c0c6', '#6d757c'], C = ['#ffc79c', '#c9773f', '#7a3d18'], [o, n] = cu ? [C, C] : !bi ? [G, G] : v === 2 ? [S, G] : [G, S], id = 'cg' + Math.round(v * 100);
  return `<svg viewBox="0 0 64 64"><defs><linearGradient id="${id}a" x2=".7" y2="1"><stop stop-color="${o[0]}"/><stop offset="1" stop-color="${o[1]}"/></linearGradient><linearGradient id="${id}b" x2=".7" y2="1"><stop stop-color="${n[0]}"/><stop offset="1" stop-color="${n[1]}"/></linearGradient></defs>
  <circle cx="32" cy="32" r="31" fill="${o[2]}"/><circle cx="32" cy="31" r="30" fill="url(#${id}a)"/><circle cx="32" cy="31.5" r="25" fill="none" stroke="${o[2]}" stroke-dasharray="1.5 4" stroke-width="2" opacity=".6"/><circle cx="32" cy="31.5" r="20.5" fill="url(#${id}b)" stroke="${n[2]}" stroke-opacity=".45"/>
  <text x="32" y="${bi ? 41 : 39}" text-anchor="middle" font-size="${bi ? 28 : 21}" font-weight="850" fill="${n[2]}">${bi ? v : Math.round(v * 100)}</text></svg>`; };
const money = v => v >= 5 ? noteFace(v) : coinFace(v);
const avaY = k => { const h = 1.25, r = Math.floor(k / 10), rows = Math.max(1, Math.ceil((FACE.data?.length || 190) / 10)); return ((r * h + .1) / (rows * h - 1) * 100).toFixed(2) + '%'; };   // row of a portrait in the photo atlas (tiles are 128 × 160)

// ---- number that rolls like a counter ----
export function roll(el, s){
  if (el.dataset.s === s) return; el.dataset.s = s; el.setAttribute('aria-label', s); const ch = [...s];
  while (el.children.length > ch.length) el.firstChild.remove();
  while (el.children.length < ch.length) el.insertBefore(document.createElement('span'), el.firstChild);
  ch.forEach((c, i) => { const n = el.children[i], d = c >= '0' && c <= '9';
    if (!d){ n.className = c === ' ' || c === '\u00a0' ? 'sp' : ''; n.textContent = c; return; }
    if (n.className !== 'od'){ n.className = 'od'; n.innerHTML = '<span>' + '0123456789'.split('').map(x => `<i>${x}</i>`).join('') + '</span>'; n.offsetWidth; }
    n.firstChild.style.transform = `translateY(${-10 * c}%)`; });
}

export class Till {
  constructor(g){
    this.g = g; this.lines = new Map(); this.st = '';
    // products in groups: the heading names the product, the key only its topping
    const single = Object.entries(MENU).find(([, m]) => m.variants.length === 1)?.[0];
    $('posPlu').innerHTML = Object.entries(MENU).flatMap(([t, m]) => m.variants.map((v, n) => { const o = { type: t, v }, many = m.variants.length > 1, top = many ? VARIANT_CS[v] || 's cukrem' : m.label, head = n ? '' : many ? `<h5 class="r${Math.ceil(m.variants.length / 3)}">${m.label}</h5>` : t === single ? '<h5 class="r1">Ostatní</h5>' : '';
      return `${head}<button class="plu-k${many ? '' : ' wide'}" data-t="${t}" data-v="${v}">${foodIco(o)}<span><strong>${top}</strong><b>${euro(itemPrice(o))}</b></span><u></u></button>`; })).join('');
    this.keys = [...document.querySelectorAll('#posPlu .plu-k')]; this.keys.forEach((b, i) => { b.style.setProperty('--i', i); if (i < 9) b.title = 'Klávesa ' + (i + 1); });
    document.querySelectorAll('#posKeys button').forEach((b, i) => { b.innerHTML = money(+b.dataset.v); b.style.setProperty('--i', i); });
    document.querySelectorAll('#pos [data-pay]').forEach(e => e.innerHTML = payIco(e.dataset.pay));
  }
  // ---- motion helpers ----
  fly(from, to, html, { ms = 420, lift = 70, size, end } = {}){
    if (!from || !to || calm()) return end?.(); const a = from.getBoundingClientRect ? from.getBoundingClientRect() : from, b = to.getBoundingClientRect(); if (!a.width || !b.width) return end?.();
    const w = size || a.width, h = size || a.height, x0 = a.left + a.width / 2 - w / 2, y0 = a.top + a.height / 2 - h / 2, dx = b.left + b.width / 2 - w / 2 - x0, dy = b.top + b.height / 2 - h / 2 - y0, k = Math.min(1, Math.max(.3, b.height / h));
    const n = document.createElement('div'); n.className = 'till-fly'; n.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px;height:${h}px`; n.innerHTML = `<div>${html}</div>`; document.body.appendChild(n);
    n.animate([{ transform: 'none' }, { transform: `translateX(${dx}px)` }], { duration: ms, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'forwards' });
    const up = Math.min(0, dy) - lift, an = n.firstChild.animate([{ transform: 'none', easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: `translateY(${up}px) scale(${(1 + k) / 2 + .1}) rotate(${dx > 0 ? 7 : -7}deg)`, offset: .45, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: `translateY(${dy}px) scale(${k})` }], { duration: ms, fill: 'forwards' });
    const fin = () => { if (!n.isConnected) return; n.remove(); end?.(); }; an.onfinish = fin; setTimeout(fin, ms + 200);
  }
  hit(el, cls = 'hit'){ if (!el) return; el.classList.remove(cls); el.offsetWidth; el.classList.add(cls); }
  open(){ clearTimeout(this.byeT); $('pos').classList.remove('hidden', 'bye'); this.lines.clear(); $('posRcpt').innerHTML = ''; this.st = ''; this.sig = ''; }
  close(){ const p = $('pos'); p.classList.add('hidden'); if (calm()) return; p.classList.add('bye'); clearTimeout(this.byeT); this.byeT = setTimeout(() => p.classList.remove('bye'), 260); }
  msg(t, cls = ''){ const m = $('posMsg'); m.textContent = t; m.className = cls; if (t){ this.hit(m, 'in'); if (cls === 'bad') this.hit($('posSheet'), 'no'); } }
  // a product was rung up: its picture jumps from the key onto the bill
  rung(o, from){ const key = from || document.querySelector(`#posPlu [data-t="${o.type}"][data-v="${o.v}"]`), p = key?.querySelector('.fi'); this.hit(key); const line = this.lines.get(o); this.fly(p, line?.offsetParent ? line : $('posScreen'), foodIco(o), { size: p?.offsetWidth }); }
  // money goes from the drawer into the hand
  gave(v){ const src = document.querySelector(`#posKeys [data-v="${v}"]`), dst = $('posTray').lastElementChild; this.hit(src); if (!dst?.dataset.k) return; dst.style.opacity = 0; this.fly(src, dst, money(v), { ms: 300, lift: 34, end: () => { dst.style.opacity = ''; this.hit(dst, 'land'); } }); }
  // the bill is torn off, stamped and carried away
  done(c){
    $('posDone')?.remove(); const sh = $('posSheet').getBoundingClientRect(), d = document.createElement('div'); d.id = 'posDone';
    d.innerHTML = `<div class="t-sheet"><h4>U HOŤÁKA</h4><small>Untermarkt, Görlitz</small>${c.order.map(o => `<p><span>${plain(o)}</span><b>${euro(itemPrice(o))}</b></p>`).join('')}${c.discount ? `<p><span>Sleva</span><b>−${euro(c.discount)}</b></p>` : ''}<p class="sum"><span>Celkem</span><b>${euro(c.price)}</b></p><svg class="stamp" viewBox="0 0 80 80"><circle cx="40" cy="40" r="34"/><path d="M25 41l11 11 20-23"/></svg></div>`;
    document.body.appendChild(d); const n = d.firstChild, r = n.getBoundingClientRect(), vis = sh.width > 0, x = vis ? sh.left - r.left : 0, y = vis ? sh.bottom - r.bottom : innerHeight / 2;
    if (calm()){ d.classList.add('st'); setTimeout(() => d.remove(), 1200); return; }
    const an = n.animate([{ transform: `translate(${x}px,${y}px)`, opacity: vis ? 1 : 0, easing: 'cubic-bezier(.3,0,.2,1)' }, { transform: `translate(${x}px,${y - 26}px) rotate(-2.5deg)`, opacity: 1, offset: .1, easing: 'cubic-bezier(.3,.1,.2,1)' }, { transform: 'translate(0,0) rotate(1.5deg)', opacity: 1, offset: .32 }, { transform: 'translate(0,-6px) rotate(.5deg)', opacity: 1, offset: .78, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: `translate(0,-${innerHeight * .75}px) rotate(-6deg)`, opacity: 1 }], { duration: 2000, fill: 'forwards' });
    setTimeout(() => d.classList.add('st'), 620); an.onfinish = () => d.remove(); setTimeout(() => d.remove(), 2300);
  }
  // ---- everything on the screen from the game's state ----
  render(){
    const g = this.g, c = g.posC; if (!c) return; const st = g.posStage || 'ring', ring = st === 'ring', cash = st === 'cash', hints = !!g.settings.hints, phone = c.pay?.kind === 'phone';
    const due = Math.round((c.tendered - c.price) * 100) / 100, given = g.trayTotal(), left = Math.round((due - given) * 100) / 100, need = cash && !c.keep && due > 0, total = ring ? g.rungTotal() : c.price;
    // customer and what they want
    if (this.sig !== c.id){ this.sig = c.id;
      $('posAva').innerHTML = (c.duo ? [c.look, c.duo.b] : [c.look]).map(L => L.photo != null ? `<i style="background-image:url(assets/tex/faces.webp?v=4);background-size:1000% auto;background-position:${(L.photo % 10) / 9 * 100}% ${avaY(L.photo)}"></i>` : `<i>${ic('user')}</i>`).join('');
      $('posWho').textContent = c.name; $('posWho').insertAdjacentHTML('beforeend', flagIco(c.lang));
      $('posItems').innerHTML = c.order.map(o => `<div data-o="${okey(o)}">${foodIco(o)}<span>${plain(o)}</span><svg class="tick" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3.5 3.5 6.5-7.5"/></svg></div>`).join(''); }
    const cnt = {}; g.rung.forEach(o => cnt[okey(o)] = (cnt[okey(o)] || 0) + 1); const lf = { ...cnt }, want = {}; c.order.forEach(o => want[okey(o)] = (want[okey(o)] || 0) + 1);
    for (const d of $('posItems').children){ const k = d.dataset.o, ok = lf[k] > 0; if (ok) lf[k]--; d.classList.toggle('ok', ok); }
    for (const b of this.keys){ const k = b.dataset.t + '|' + b.dataset.v, n = cnt[k] || 0; b.classList.toggle('hint', hints && ring && (want[k] || 0) > n); const u = b.lastChild; if (u.textContent !== (n ? String(n) : '')){ u.textContent = n || ''; if (n) this.hit(u, 'pop'); } }
    $('posPaid').innerHTML = c.card ? `${payIco(phone ? 'phone' : 'card')}<span>${phone ? 'Platí mobilem' : 'Platí kartou'}</span>` : `${payIco('cash')}<span>Platí hotově</span>`;
    // bill
    { const R = $('posRcpt'); for (const [o, n] of this.lines) if (!g.rung.includes(o)){ this.lines.delete(o); n.removeAttribute('data-r'); n.classList.add('out'); setTimeout(() => n.remove(), calm() ? 0 : 200); }
      const spare = { ...want }; g.rung.forEach((o, i) => { let n = this.lines.get(o); if (!n){ n = document.createElement('div'); n.className = 'ln'; n.innerHTML = `<p><span>${plain(o)}</span><b>${euro(itemPrice(o))}</b></p>`; n.title = 'Klepnutím smažeš'; R.appendChild(n); this.lines.set(o, n); } n.dataset.r = i; n.classList.toggle('extra', !((spare[okey(o)] = (spare[okey(o)] || 0) - 1) >= 0)); });
      $('posSheet').classList.toggle('empty', !g.rung.length); $('posDisc').textContent = c.discount ? 'Sleva −' + euro(c.discount) : ''; }
    roll($('posScreen'), euro(total));
    // which work area
    if (this.st !== st){ const first = !this.st; this.st = st; for (const [id, s] of [['posRing', 'ring'], ['posCash', 'cash'], ['posCard', 'card']]){ $(id).style.display = s === st ? '' : 'none'; if (s === st) this.hit($(id), first ? 'first' : 'enter'); }
      $('pos').dataset.st = st; $('posTray').innerHTML = ''; this.tk = [];
      if (cash){ $('posGot').innerHTML = NOTE[c.tendered] ? noteFace(c.tendered) : payIco('cash'); const got = $('posGot'); got.style.opacity = 0; requestAnimationFrame(() => this.fly($('posAva'), got, got.innerHTML, { ms: 520, lift: 40, size: 0, end: () => { got.style.opacity = ''; this.hit(got, 'land'); } })); } }
    if (cash){
      $('posGotV').textContent = euro(c.tendered); $('posBillV').textContent = euro(c.price);
      $('posGive2').style.display = need ? '' : 'none'; $('posExact').style.display = need ? 'none' : ''; $('posExact').querySelector('b').textContent = c.keep ? 'Zbytek si nechte' : 'Dal ti to přesně'; $('posExact').querySelector('span').textContent = c.keep ? `Spropitné ${euro(due)} je tvoje.` : 'Nic nevracíš, stačí vytisknout účtenku.';
      const T = $('posTray'), t = g.tray; if (this.tk.length !== t.length || this.tk.some((v, i) => v !== t[i])){ T.innerHTML = t.map((v, i) => `<button data-k="${i}" class="${v >= 5 ? 'note' : 'coin'}" title="Vrátit do šuplíku">${money(v)}</button>`).join(''); this.tk = [...t]; }
      roll($('posGiven'), euro(given)); const ex = Math.abs(left) < .001; $('posLeft').textContent = !hints ? 'V ruce' : ex ? 'Sedí přesně' : left > 0 ? given ? `Ještě ${euro(left)}` : 'V ruce' : `O ${euro(-left)} víc`; $('posHand').className = 't-hand' + (hints ? ex ? ' ok' : left < 0 ? ' over' : '' : '');
      $('posBar').style.transform = `scaleX(${hints && due > 0 ? Math.min(1, given / due) : 0})`;
      const ks = [...document.querySelectorAll('#posKeys [data-v]')], best = Math.max(...ks.map(b => +b.dataset.v).filter(v => v <= left + .001)); ks.forEach(b => b.classList.toggle('hint', hints && need && left > .001 && +b.dataset.v === best)); }
    // one sentence that says what to do right now
    { const n = g.rung.length, extra = Object.values(lf).some(v => v > 0), missing = c.order.length - n, pay = c.card ? 'Kartou' : 'Hotově', t = g.termPh;
      const say = ring ? (hints && extra ? 'Něco je navíc, smaž to' : hints && n && g.rungOk() ? `Klepni na ${pay}` : n && hints ? `Naťukej ještě ${missing}` : 'Naťukej, co si dali') : cash ? (!need ? (c.keep ? 'Zbytek je pro tebe' : 'Dal ti to přesně') : `Vrať <b>${euro(due)}</b>`) : g.cardStage === 2 ? 'Zaplaceno' : g.termWait ? 'Potvrď částku' : { dec: 'Karta neprošla', err: 'Zkouší to znovu', pin: 'Zadává PIN', proc: 'Banka ověřuje platbu' }[t] || 'Počkej, zákazník platí', D = $('posDo');
      if (D.dataset.s !== say){ D.dataset.s = say; D.innerHTML = say; this.hit(D, 'in'); } $('posPlu').classList.toggle('dim', hints && (n ? !extra : true)); }
    // buttons
    const show = (id, on) => $(id).style.display = on ? '' : 'none', okRung = ring && g.rung.length > 0 && g.rungOk();
    show('posStorno', ring); show('posPayCash', ring); show('posPayCard', ring); show('posCfm', !ring); show('posClear', need); show('posInsta', c.insta && !c.instaDone);
    $('posStorno').disabled = $('posPayCash').disabled = $('posPayCard').disabled = !g.rung.length; $('posClear').disabled = !g.tray.length;
    $('posPayCash').classList.toggle('want', hints && okRung && !c.card); $('posPayCard').classList.toggle('want', hints && okRung && !!c.card);
    const ph = g.termPh, ready = st === 'card' ? g.cardStage === 2 || g.termWait : !need || !hints || Math.abs(left) < .001;
    const label = st !== 'card' ? (c.keep ? 'Nechat si zbytek' : need ? 'Vydat zpátky' : 'Vytisknout účtenku') : g.cardStage === 2 ? 'Vytisknout účtenku' : g.termWait ? 'Potvrdit částku' : { dec: 'Zamítnuto', err: 'Chyba čtení' }[ph] || 'Čekej…';
    const B = $('posCfm'), busy = st === 'card' && !ready, sig = label + busy; if (B.dataset.s !== sig){ B.dataset.s = sig; B.innerHTML = (busy ? '<i class="spin"></i>' : ic('check')) + `<span>${label}</span>`; }
    B.disabled = busy; B.classList.toggle('want', ready); B.classList.toggle('bad', busy && (ph === 'dec' || ph === 'err'));
  }
}
