// v9 – UI: responsive layout, settings screen, interactive help (advice, guide arrow, coach, help center, guided tour)
import * as THREE from 'three';
import { PRESETS, PRESET_INFO } from './gfx.js';
import { RECIPES, STATIONS } from './game.js';
import { MENU } from './dialogue.js';

const $ = id => document.getElementById(id);
export const ic = (n, cls = '') => `<svg class="ic ${cls}"><use href="#i-${n}"/></svg>`;
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ITEM_IC = { churros: 'churros', poffertjes: 'poff', apfelkrapfen: 'donut', kakao: 'cup' };
const STATION_IC = { press: 'wand', fryer: 'fire', sugar: 'spark', cone: 'cone', pan: 'poff', topping: 'spark', krapfen: 'donut', kakao: 'cup', pass: 'stall', door: 'door', register: 'register' };

// =====================================================================================
// Layout: one scale unit (--u) + a layout class per device shape
// =====================================================================================
export function initLayout(app){
  const apply = () => {
    const w = innerWidth, h = innerHeight, phone = Math.min(w, h) < 520, touch = app.isTouch;
    const lay = phone ? (h > w ? 'pp' : 'pl') : (w < 1100 || touch) ? 'tab' : 'desk';
    let u = lay === 'desk' ? Math.min(w / 1366, h / 800) * 1.05 : lay === 'tab' ? Math.min(w / 1100, h / 760) : lay === 'pl' ? h / 430 : w / 420;
    u = THREE.MathUtils.clamp(u, lay === 'desk' ? .85 : .7, lay === 'desk' ? 1.3 : lay === 'tab' ? 1.1 : .95) * (app.settings.uiScale || 1);
    document.documentElement.style.setProperty('--u', u.toFixed(3));
    for (const l of ['pp', 'pl', 'tab', 'desk']) document.body.classList.toggle('lay-' + l, l === lay);
    app.layout = lay;
  };
  addEventListener('resize', apply); addEventListener('orientationchange', () => setTimeout(apply, 120));
  apply(); app.applyLayout = apply;
}

// held item: emoji from the game → our icon set
export function initHeldIcon(){
  const el = $('heldIco'); if (!el) return;
  const map = Object.fromEntries(Object.entries(MENU).map(([k, m]) => [m.icon, ITEM_IC[k]]));
  const fix = () => { const t = el.textContent.trim(); if (!t || el.querySelector('svg')) return; el.innerHTML = ic(map[t] || 'hands'); };
  new MutationObserver(fix).observe(el, { childList: true, characterData: true, subtree: true }); fix();
}

// =====================================================================================
// Settings screen (built from a schema, everything explained in plain words)
// =====================================================================================
const TABS = [
  ['gfx', 'monitor', 'Grafika'], ['audio', 'volume', 'Zvuk'], ['controls', 'gamepad', 'Ovládání'], ['game', 'stall', 'Hra a nápověda'], ['ai', 'brain', 'AI zákazníci'], ['acc', 'user', 'Účet'],
];
const sw = (k) => `<label class="sw"><input type="checkbox" data-k="${k}"><i></i></label>`;
const opt = (icon, title, txt, ctl, cls = '') => `<div class="opt ${cls}">${ic(icon)}<div class="opt-txt"><b>${title}</b>${txt ? `<small>${txt}</small>` : ''}</div><div class="opt-ctl">${ctl}</div></div>`;
const range = (k, min, max, step, fmt = '') => `<input type="range" data-k="${k}" data-t="num" min="${min}" max="${max}" step="${step}"><span class="val" data-v="${k}" data-f="${fmt}"></span>`;
const seg = (k, items) => `<div class="seg2" data-seg="${k}">${items.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>`;

function settingsHTML(app){
  const dots = n => '<span class="dots">' + Array.from({ length: 7 }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('') + '</span>';
  const presets = Object.entries(PRESET_INFO).map(([k, p]) => `<button class="preset" data-preset="${k}"><b>${p.name}${k === 'rt' ? ' <span class="tag rt">RT</span>' : ''}</b><small>${p.who}</small><span class="meters"><span class="mrow sm"><span>Plynulost</span>${dots(p.smooth + (p.smooth > 3 ? 2 : p.smooth > 1 ? 1 : 0))}</span><span class="mrow"><span>Krása</span>${dots(p.pretty)}</span></span></button>`).join('');
  return {
    gfx: `<h3 class="sp-title">Jak má hra vypadat?</h3><p class="sp-lead">Vyber jednu možnost. Čím víc vlevo, tím plynulejší. Čím víc vpravo, tím hezčí – ale potřebuje silnější zařízení. Když si nevíš rady, klikni na <b>Vybrat za mě</b>.</p>
      <div class="reco">${ic('wand')}<div><b id="recoTitle">Doporučeno pro tvoje zařízení</b><span id="recoTxt"></span></div><button class="btn small primary" id="recoBtn">Vybrat za mě</button></div>
      <div class="presets" id="presetGrid">${presets}</div>
      ${opt('moon', 'Denní doba', 'Noc má světýlka a atmosféru, ve dne je víc vidět.', seg('tod', [['night', 'Noc'], ['day', 'Den']]))}
      <details class="adv" id="gfxAdv"><summary>${ic('sliders')}Pokročilé nastavení (pro znalce)${ic('chevd', 'chv')}</summary><div class="advbody">
        <p class="hint">Když tady něco změníš, předvolba se přepne na <b>Vlastní</b>.</p>
        ${opt('layers', 'Ostrost obrazu', 'Kolik pixelů hra kreslí. 1× = jako obrazovka, víc = ostřejší (supersampling), míň = rychlejší.', range('res', .5, 3, .25, 'x'), 'col')}
        ${opt('refresh', 'Automatická plynulost', 'Když se hra začne sekat, sama na chvíli sníží ostrost.', sw('autoRes'))}
        ${opt('sun', 'Stíny', 'Vyšší kvalita = měkčí a ostřejší stíny, ale pomalejší.', `<select data-k="shadows"><option value="off">Vypnuté</option><option value="low">Nízké</option><option value="high">Vysoké</option><option value="ultra">Ultra</option><option value="extreme">Extrémní (8K)</option></select>`)}
        ${opt('bulb', 'Stíny od lampy ve stánku', 'Lampa nad pultem vrhá vlastní stíny. Hodně náročné.', sw('lampShadows'))}
        ${opt('layers', 'Ambientní okluze (GTAO)', 'Realistické ztmavení koutů a míst, kde se věci dotýkají. Scéna vypadá víc „3D“.', sw('ao'))}
        ${opt('ray', 'Odrazy na mokré dlažbě (ray-marching)', 'Paprsky se ve scéně odrážejí od mokrých kostek a ledu na kašně – odrážejí se v nich světýlka. Jen pro silná PC.', sw('ssr'))}
        ${opt('spark', 'Záře světel (bloom)', 'Světýlka a lampy jemně září.', sw('bloom'))}
        ${opt('target', 'Vyhlazování hran', 'Zubaté hrany. MSAA je rychlé, SMAA vyhladí i textury.', seg('aa', [['off', 'Vyp.'], ['msaa', 'MSAA'], ['smaa', 'SMAA']]))}
        ${opt('camera', 'Filmový vzhled', 'Teplejší barvy, jemná vinětace a filmové zrno.', sw('grade'))}
        ${opt('snow', 'Padající sníh', '', sw('snow'))}
        ${opt('snow', 'Množství sněhu', '', range('snowAmt', 100, 9000, 100), 'col')}
        ${opt('users', 'Lidé na trhu', 'Kolik lidí chodí po náměstí. Méně = plynulejší.', range('crowd', 0, 30, 1), 'col')}
        ${opt('view', 'Zorné pole (FOV)', 'Jak široký výhled máš. Víc = vidíš víc do stran.', range('fov', 40, 90, 1, '°'), 'col')}
        ${opt('clock', 'Ukazovat FPS', 'Počet snímků za sekundu v rohu obrazovky.', sw('fps'))}
        ${opt('cpu', 'Která grafická karta', 'Notebooky mají často dvě. Změna se projeví po restartu hry.', `<select id="sGpu"><option value="high">Výkonná (doporučeno)</option><option value="default">Podle prohlížeče</option><option value="low">Úsporná</option></select>`)}
        <button class="btn" id="gpuReload" style="display:none">${ic('refresh')}Použít a restartovat hru</button>
        <div class="gpu-box" id="gpuInfo"></div>
      </div></details>`,
    audio: `<h3 class="sp-title">Zvuk</h3><p class="sp-lead">Posuvníkem doleva ztišíš, doprava zesílíš.</p>
      ${opt('volume', 'Hudba', 'Vánoční hudba na pozadí.', range('musicVol', 0, 1, .05, '%'), 'col')}
      ${opt('bulb', 'Zvukové efekty', 'Fritéza, zvonek, kasa, kroky…', range('sfxVol', 0, 1, .05, '%'), 'col')}`,
    controls: `<h3 class="sp-title">Ovládání a rozhraní</h3><p class="sp-lead">Uprav si, jak velké je rozhraní a jak rychle se kamera otáčí.</p>
      ${opt('phone', 'Velikost rozhraní', 'Zvětší nebo zmenší všechna tlačítka a texty. Změnu uvidíš hned.', range('uiScale', .7, 1.4, .05, '%'), 'col')}
      ${opt('mouse', 'Citlivost kamery', 'Jak rychle se rozhlížíš myší nebo prstem.', range('sens', .3, 2.5, .1, 'x'), 'col')}
      ${opt('touch', 'Vibrace', 'Telefon jemně zavibruje při důležitých věcech.', sw('vibe'))}
      ${opt('help', 'Prohlídka ovládání', 'Krok za krokem ti ukážu, co je na obrazovce.', `<button class="btn small" id="tourBtn">${ic('play')}Spustit</button>`)}
      ${opt('refresh', 'Úvodní návod', 'Ukáže se znovu při příští hře.', `<button class="btn small" id="resetCtrl">Ukázat znovu</button>`)}`,
    game: `<h3 class="sp-title">Hra a nápověda</h3><p class="sp-lead">Jak moc ti má hra pomáhat.</p>
      ${opt('bulb', 'Nápověda', '<b>Hodně</b> = hra ti sama poradí, když se zasekneš, a ukáže šipku. <b>Normální</b> = poradí, když dlouho nevíš. <b>Vypnutá</b> = žádné rady ani šipky.', seg('helpLevel', [['off', 'Vypnutá'], ['normal', 'Normální'], ['max', 'Hodně']]), 'col')}
      ${opt('users', 'Kolik chodí zákazníků', '', seg('difficulty', [['easy', 'Pohodička'], ['normal', 'Normálně'], ['hard', 'Hodně']]), 'col')}
      ${opt('chat', 'Titulky a překlad', 'Co lidé říkají německy, polsky nebo anglicky, uvidíš i česky.', sw('subs'))}`,
    ai: `<h3 class="sp-title">AI zákazníci</h3><p class="sp-lead">Zákazníci si s tebou můžou povídat úplně volně – napíšeš cokoli a odpoví. Funguje to zdarma a bez přihlášení.</p>
      ${opt('brain', 'Chytří zákazníci (AI)', 'Když AI nejde, použijí se vestavěné věty – hra funguje vždy.', `<label class="sw"><input type="checkbox" id="sAiOn"><i></i></label>`)}
      <p class="hint" id="aiStatus"></p>
      <div class="sp-sec">Jazyky zákazníků</div>
      <div class="lang-row"><label><input type="checkbox" class="sLang" value="de"> Němčina</label><label><input type="checkbox" class="sLang" value="pl"> Polština</label><label><input type="checkbox" class="sLang" value="cs"> Čeština</label><label><input type="checkbox" class="sLang" value="en"> Angličtina</label></div>
      <details class="adv"><summary>${ic('sliders')}Pokročilé – výběr AI${ic('chevd', 'chv')}</summary><div class="advbody">
        ${opt('cpu', 'Poskytovatel AI', '', `<select id="sAiProv"><option value="auto">Automaticky (doporučeno)</option><option value="chrome">Vestavěná AI Chrome</option><option value="local">Lokální model na GPU</option><option value="free">Online Pollinations</option><option value="puter">Puter (účet)</option><option value="claude">Claude (vlastní klíč)</option></select>`)}
        ${opt('cpu', 'Model (Puter)', '', `<select id="sPutModel"><option value="gpt-4o-mini">GPT-4o mini</option><option value="gpt-5-nano">GPT-5 nano</option><option value="gemini-2.0-flash">Gemini 2.0 Flash</option><option value="deepseek-chat">DeepSeek Chat</option><option value="claude-sonnet-4">Claude Sonnet 4</option></select>`)}
        <div class="row"><button class="btn small" id="puterSign">Přihlásit se k Puter</button><span id="puterState" class="hint"></span></div>
        ${opt('cpu', 'Lokální model', 'Stáhne se jednou do zařízení, pak funguje bez internetu.', `<select id="sLocalModel"><option value="fast">Rychlý (~1 GB)</option><option value="smart">Chytřejší (~2 GB)</option></select>`)}
        <div class="row"><button class="btn small" id="aiDownload">Stáhnout AI do zařízení</button><span id="aiDlState" class="hint"></span></div>
        ${opt('key', 'Anthropic API klíč', 'Jen pro poskytovatele Claude. Ukládá se jen v tomto zařízení.', `<input type="password" id="sAiKey" placeholder="sk-ant-…">`, 'col')}
        ${opt('brain', 'Model Claude', '', `<select id="sAiModel"><option value="claude-opus-5-5">Claude Opus 5.5</option><option value="claude-sonnet-5-5">Claude Sonnet 5.5</option><option value="claude-haiku-5-5">Claude Haiku 5.5 (nejrychlejší)</option></select>`)}
      </div></details>`,
    acc: `<h3 class="sp-title">Účet a uložení</h3><div id="accInfo"></div>
      <button class="btn" id="exportSave">${ic('doc')}Zkopírovat kód uložení</button>
      <button class="btn" id="importSave">${ic('refresh')}Načíst uložení z kódu</button>
      <button class="btn primary" id="restoreMoney">${ic('refresh')}Vrátit peníze ztracené při výpadku (jednou)</button>
      <button class="btn danger" id="resetSave">${ic('trash')}Smazat celý postup</button>`,
  };
}

export function buildSettings(app, hooks){
  const html = settingsHTML(app);
  $('setTabs').innerHTML = TABS.map(([k, i, n], j) => `<button data-st="${k}" class="${j ? '' : 'on'}">${ic(i)}<span>${n}</span></button>`).join('');
  $('setPages').innerHTML = TABS.map(([k], j) => `<section class="set-page ${j ? '' : 'on'}" data-sp="${k}">${html[k]}</section>`).join('');
  const s = app.settings;
  $('setTabs').addEventListener('click', e => { const b = e.target.closest('button[data-st]'); if (!b) return;
    for (const x of $('setTabs').children) x.classList.toggle('on', x === b);
    document.querySelectorAll('.set-page').forEach(p => p.classList.toggle('on', p.dataset.sp === b.dataset.st)); $('setPages').scrollTop = 0; });
  let savedT;
  const saved = () => { $('setSaved').classList.add('on'); clearTimeout(savedT); savedT = setTimeout(() => $('setSaved').classList.remove('on'), 1200); };
  const fmtVal = (k, v) => { const el = document.querySelector(`[data-v="${k}"]`); if (!el) return; const f = el.dataset.f; el.textContent = f === '%' ? Math.round(v * 100) + ' %' : f === 'x' ? Number(v).toFixed(2).replace(/\.?0+$/, '') + '×' : v + (f || ''); };
  const set = (k, v, from) => { s[k] = v; fmtVal(k, v); hooks.changed(k, from); saved(); };
  // switches / ranges / selects bound to settings keys
  $('setPages').addEventListener('input', e => { const el = e.target; const k = el.dataset.k; if (!k) return;
    if (el.type === 'range'){ fmtVal(k, +el.value); if (k === 'uiScale' || k === 'musicVol' || k === 'sfxVol' || k === 'sens') set(k, +el.value, 'input'); } });
  $('setPages').addEventListener('change', e => { const el = e.target; const k = el.dataset.k; if (!k) return;
    set(k, el.type === 'checkbox' ? el.checked : el.dataset.t === 'num' ? +el.value : el.value, 'change'); });
  $('setPages').addEventListener('click', e => {
    const sb = e.target.closest('.seg2 button'); if (sb){ const k = sb.parentElement.dataset.seg; set(k, sb.dataset.v, 'seg'); syncSeg(k); return; }
    const pb = e.target.closest('[data-preset]'); if (pb){ hooks.preset(pb.dataset.preset); refresh(); saved(); return; }
  });
  $('recoBtn').onclick = () => { hooks.preset(hooks.recommend()); refresh(); saved(); app.toast?.('Nastaveno podle tvého zařízení', 'good'); };
  const syncSeg = k => document.querySelectorAll(`[data-seg="${k}"] button`).forEach(b => b.classList.toggle('on', b.dataset.v === String(s[k])));
  function refresh(){
    document.querySelectorAll('#setPages [data-k]').forEach(el => { const v = s[el.dataset.k]; if (el.type === 'checkbox') el.checked = !!v; else el.value = v; if (el.type === 'range') fmtVal(el.dataset.k, v); });
    document.querySelectorAll('[data-seg]').forEach(x => syncSeg(x.dataset.seg));
    document.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('on', b.dataset.preset === s.quality));
    const r = hooks.recommend(); $('recoTxt').textContent = `Pro tohle zařízení doporučuju: ${PRESET_INFO[r].name}.` + (s.quality === 'custom' ? ' Teď máš vlastní nastavení.' : '');
  }
  return { refresh };
}

// =====================================================================================
// Interactive help
// =====================================================================================
const HOW = {
  fryer: t => [
    ['fire', 'Fritéza stojí na <b>zadním pultu</b>. Nejdřív ji <b>zapni vypínačem</b> – olej se nahřívá na 180 °C, chvilku to trvá.'],
    ['target', 'Když je koš v oleji, sleduj ukazatel. Vytáhni ho, když je ručička v <b>zelené zóně</b>. Brzo = syrové, pozdě = spálené.'],
    ['hand', t ? 'Na fritézu <b>ťukni</b> a pak zmáčkni velké žluté tlačítko <b>Použít</b>.' : 'Podívej se na fritézu (křížek zežloutne) a zmáčkni <kbd>E</kbd> nebo klikni.'],
  ],
  press: t => [
    ['wand', 'Lis je ta velká páka na zadním pultu. 1) <b>Naplň ho těstem</b>.'],
    ['refresh', t ? '2) <b>Krouž prstem dokola</b> v kroužku vpravo – těsto teče ven.' : '2) Klikni a <b>krouž myší dokola</b> jako klikou – těsto teče ven.'],
    ['check', '3) Když je délka v <b>zelené</b>, ustřihni nůžkami (' + (t ? 'tlačítko <b>Odstřihnout</b>' : '<kbd>E</kbd>') + '). Olej ve fritéze musí být horký.'],
  ],
  sugar: t => [['spark', 'Koš z fritézy <b>vysyp do cukru se skořicí</b> – vzniknou 3 porce.'], ['hand', 'Potom si vždycky <b>vezmi jednu porci</b> a dej ji do kornoutku.']],
  cone: t => [['cone', 'U kornoutků dej churros <b>do kornoutku</b>.'], ['star', 'Pak vyber <b>dip</b>. Ten, který zákazník chce, má v nabídce <b>hvězdičku</b>.']],
  pan: t => [['fire', '<b>Zapal plyn</b> knoflíky pod pánví a počkej, až se nahřeje.'], ['hand', (t ? '<b>Drž</b> tlačítko Použít' : '<b>Drž</b> <kbd>E</kbd>') + ' a lij těsto do důlků. Pusť v zelené.'], ['refresh', 'Až zezlátnou (zelená), <b>otoč</b> je. Pak druhou stranu <b>sundej</b>.']],
  topping: t => [['star', 'Vyber polevu, kterou zákazník chce – má v nabídce <b>hvězdičku</b>.']],
  krapfen: t => [['donut', 'Otevři vitrínu a <b>vezmi 3 Apfelkrapfen</b>.'], ['chef', 'Když je vitrína prázdná, <b>řekni tátovi</b> – doplní ji.']],
  kakao: t => [['cup', (t ? '<b>Drž</b> tlačítko Použít' : '<b>Drž</b> <kbd>E</kbd>') + ' a natáčej čokoládu.'], ['target', '<b>Pusť</b>, když je hrnek v zelené zóně – akorát po okraj.']],
  pass: t => [['stall', 'Hotové jídlo <b>polož na pult</b> vpředu – zákazník si ho sám vezme.'], ['hand', 'Nebo dojdi přímo k zákazníkovi a zmáčkni <b>Podat</b>.']],
  cust: t => [['users', 'Zákazník stojí u pultu. Jeho objednávku vidíš na <b>lístku vpravo</b>.'], ['hand', (t ? 'Ťukni na něj nebo na lístku zmáčkni' : 'Podívej se na něj a zmáčkni <kbd>E</kbd>, nebo na lístku klikni na') + ' <b>Podat</b>.']],
  dawid: t => [['chef', 'Táta Dawid stojí <b>vpravo ve stánku</b>.'], ['chat', (t ? '<b>Ťukni na něj</b>' : 'Podívej se na něj a <b>klikni</b> nebo zmáčkni <kbd>T</kbd>') + ' – otevře se povídání. Vyber, co mu odpovíš, nebo mu napiš cokoli.']],
  pay: t => [['register', 'Zákazník chce <b>zaplatit</b>. Na jeho lístku vpravo zmáčkni <b>Zaplatit</b>.'], ['register', 'Na kase naklikej objednávku na tlačítkách zboží (co zákazník chce, je vlevo).'], ['coin', 'Pak <b>HOTOVĚ</b> (otevře šuplík, vrať drobné a <b>Vydat drobné</b>) nebo <b>KARTOU</b> (potvrď částku zeleným ✓ na terminálu a počkej na SCHVÁLENO).']],
  idle: t => [['clock', 'Teď nikdo nečeká – <b>nikam nespěchej</b>.'], ['wand', 'Můžeš si předem připravit <b>těsto do lisu</b> a <b>zapnout fritézu</b>.'], ['chef', 'Nebo si <b>popovídej s tátou</b> či vyjdi dveřmi na náměstí.']],
};

export class Helper {
  constructor(app, { walkTo }){
    this.app = app; this.walkTo = walkTo; this.sig = ''; this.sigT = 0; this.snooze = 0; this.tips = new Set(JSON.parse(localStorage.getItem('uh_tips') || '[]'));
    this.proj = new THREE.Vector3(); this.coachOn = false; this.howOpen = false;
    $('objGo').onclick = () => this.go();
    $('objHow').onclick = () => { this.howOpen = !this.howOpen; this.renderHow(true); };
    $('objToggle').onclick = e => { e.stopPropagation(); const m = $('objective').classList.toggle('mini'); localStorage.setItem('uh_objMini', m ? '1' : '0'); };
    $('coachX').onclick = () => this.hideCoach(true);
    $('hudHelp').onclick = () => this.openCenter('now');
    if (localStorage.getItem('uh_objMini') === '1' || (localStorage.getItem('uh_objMini') == null && app.layout === 'pp')) $('objective').classList.add('mini');
    // help center tabs
    $('helpTabs').addEventListener('click', e => { const b = e.target.closest('button[data-ht]'); if (b) this.renderCenter(b.dataset.ht); });
    for (const id of ['bookClose', 'bookX']) $(id).onclick = () => this.closeCenter();
  }
  get level(){ return this.app.settings.helpLevel || 'normal'; }
  // what should the player do right now?  {key, text, target, howKey}
  advice(){
    const g = this.app.game; if (!g) return null;
    const pay = g.customers.find(c => c.state === 'topay');
    if (pay) return { text: `${pay.name} chce zaplatit – otevři kasu`, howKey: 'pay', target: { cust: pay }, pay };
    const p = g.planCache || {}; const t = p.target;
    const howKey = t?.cust ? 'cust' : t?.key || 'idle';
    return { text: p.text || '', howKey, target: t, plan: p };
  }
  go(){
    const a = this.advice(); if (!a) return;
    if (a.pay){ this.app.game.openPOS(a.pay); return; }
    if (!a.target){ this.app.toast('Teď nikam jít nemusíš – nikdo nečeká'); return; }
    this.walkTo(a.target);
  }
  howHTML(key){ const t = this.app.isTouch; return (HOW[key] || HOW.idle)(t).map(([i, h]) => `<div class="how-row">${ic(i)}<span>${h}</span></div>`).join(''); }
  renderHow(force){
    const box = $('objHowBox'); if (!this.howOpen){ box.classList.add('hidden'); return; }
    const a = this.advice(); const k = a?.howKey || 'idle'; if (!force && this._howKey === k) return; this._howKey = k;
    box.innerHTML = this.howHTML(k); box.classList.remove('hidden');
  }
  showCoach(title, text, actions = []){
    $('coachTitle').textContent = title; $('coachText').innerHTML = text;
    $('coachAct').innerHTML = actions.map((a, i) => `<button class="chip ${a.gold ? 'gold' : ''}" data-i="${i}">${a.icon ? ic(a.icon) : ''}${a.label}</button>`).join('');
    $('coachAct').onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; const a = actions[+b.dataset.i]; this.hideCoach(); a.run?.(); };
    $('coach').classList.remove('hidden'); this.coachOn = true; this.coachT = 18;
    if (this.app.settings.vibe) navigator.vibrate?.(30);
  }
  hideCoach(user){ $('coach').classList.add('hidden'); this.coachOn = false; if (user) this.snooze = this.level === 'max' ? 30 : 75; }
  tipOnce(id, title, text, actions){ if (this.tips.has(id) || this.level === 'off') return false; this.tips.add(id); localStorage.setItem('uh_tips', JSON.stringify([...this.tips])); this.showCoach(title, text, actions); return true; }
  // called every frame while playing
  update(dt, camera){
    const g = this.app.game, on = this.app.view === 'game' && g?.running, lvl = this.level;
    const edge = $('guideEdge');
    if (!on){ edge.classList.add('hidden'); return; }
    const a = this.advice();
    $('objective').classList.toggle('hidden', lvl === 'off');
    // v10 perf: layout reads (getBoundingClientRect/offsetWidth) force the browser to recompute the page layout – do them only a few times a second
    const slow = ((this._fr = (this._fr || 0) + 1) % 12) === 1;
    if (slow){ const sb = $('stats').getBoundingClientRect(); if (sb.height){ const top = Math.round(sb.bottom + 8); if (top !== this._objTop){ this._objTop = top; $('objective').style.top = top + 'px'; } } }
    this.renderHow(false);
    // stuck detector: same advice for a long time → offer help
    const sig = (a?.text || '') + '|' + (a?.howKey || '');
    if (sig !== this.sig){ this.sig = sig; this.sigT = 0; if (this.coachOn && this.coachKind === 'stuck') this.hideCoach(); }
    else if (!g.k?.busy && !g.crankOn && !g.posC && !g.chatWith) this.sigT += dt;
    this.snooze = Math.max(0, this.snooze - dt);
    if (this.coachOn){ this.coachT -= dt; if (this.coachT <= 0) this.hideCoach(); }
    const limit = lvl === 'max' ? 16 : 40;
    if (lvl !== 'off' && !this.coachOn && !this.snooze && this.sigT > limit && a?.howKey !== 'idle'){
      this.sigT = -30; this.coachKind = 'stuck';
      this.showCoach('Nevíš si rady?', `${esc(a.text)}<br><span style="opacity:.8">${(HOW[a.howKey] || HOW.idle)(this.app.isTouch)[0][1]}</span>`, [
        { label: 'Doveď mě tam', icon: 'nav', gold: true, run: () => this.go() },
        { label: 'Vysvětli víc', icon: 'bulb', run: () => this.openCenter('now') },
        { label: 'Zvládnu to', run: () => { this.snooze = 120; } },
      ]);
    }
    // first-time tips
    if (!this.coachOn && lvl !== 'off'){
      const w = g.customers.find(c => c.state === 'wait');
      if (w) this.tipOnce('firstCustomer', 'Přišel zákazník!', 'Co chce, vidíš na <b>lístku vpravo nahoře</b>. Panel vlevo ti vždy řekne <b>další krok</b> – a žlutá šipka ukáže, kam jít.', [{ label: 'Doveď mě', icon: 'nav', gold: true, run: () => this.go() }]);
      else if (a?.pay) this.tipOnce('firstPay', 'Placení', 'Zmáčkni <b>Zaplatit</b> na lístku. Na kase naklikej objednávku a zvol <b>HOTOVĚ</b> nebo <b>KARTOU</b> podle toho, čím zákazník platí.', [{ label: 'Otevřít kasu', icon: 'register', gold: true, run: () => this.go() }]);
      else if (g.held && a?.howKey === 'pass') this.tipOnce('firstPass', 'Máš hotovo!', 'Hotové jídlo polož na <b>pult</b> vpředu nebo ho podej zákazníkovi.', [{ label: 'Doveď mě', icon: 'nav', gold: true, run: () => this.go() }]);
    }
    // off-screen guide arrow
    const tp = lvl !== 'off' && a?.target ? g.targetPos(a.target) : null;
    if (!tp){ edge.classList.add('hidden'); return; }
    const v = this.proj.copy(tp).project(camera), behind = v.z > 1;
    let x = v.x, y = v.y; if (behind){ x = -x; y = -y; }
    const inside = !behind && Math.abs(x) < .92 && Math.abs(y) < .88;
    if (inside){ edge.classList.add('hidden'); return; }
    const m = Math.max(Math.abs(x) / .86, Math.abs(y) / .78, 1e-3); if (behind && m < 1){ x /= m; y /= m; } else { x /= Math.max(m, 1); y /= Math.max(m, 1); }
    const W = innerWidth, H = innerHeight; const sx = (x + 1) / 2 * W, sy = (1 - y) / 2 * H;
    if (slow || !this._ob){ this._ew = edge.offsetWidth || 120; this._eh = edge.offsetHeight || 30; this._ob = $('objective').getBoundingClientRect(); }
    const ew = this._ew, eh = this._eh;
    let ex = THREE.MathUtils.clamp(sx, ew / 2 + 8, W - ew / 2 - 8), ey = THREE.MathUtils.clamp(sy, eh / 2 + 8, H - eh / 2 - 8);
    const ob = this._ob;   // never cover the objective panel
    if (ob.width && ex - ew / 2 < ob.right + 6 && ey + eh / 2 > ob.top - 6 && ey - eh / 2 < ob.bottom + 6) ey = ob.bottom + eh / 2 + 8 > H - eh ? ob.top - eh / 2 - 8 : ob.bottom + eh / 2 + 8;
    ex = Math.round(ex); ey = Math.round(ey); const rot = Math.round(Math.atan2(x, y) * 100) / 100;
    if (ex !== this._ex || ey !== this._ey){ this._ex = ex; this._ey = ey; edge.style.left = ex + 'px'; edge.style.top = ey + 'px'; }
    if (rot !== this._rot){ this._rot = rot; (this._edgeIc ||= edge.querySelector('.ic')).style.transform = `rotate(${rot}rad)`; }
    const dist = this.app.player ? Math.hypot(tp.x - this.app.player.pos.x, tp.z - this.app.player.pos.z) : 0;
    const name = a.target.cust ? a.target.cust.name : a.target.key === 'dawid' ? 'Táta' : STATIONS[a.target.key]?.n?.split(' –')[0] || '';
    const gt = `${name} · ${dist.toFixed(0)} m`; if (gt !== this._gt){ this._gt = gt; $('guideEdgeTxt').textContent = gt; }
    edge.classList.remove('hidden');
  }

  // ---------------- help center ----------------
  openCenter(tab = 'now'){ this.app.hooks.openOverlay(); $('book').classList.remove('hidden'); this.renderCenter(tab); }
  closeCenter(){ $('book').classList.add('hidden'); this.app.hooks.closeOverlay(); }
  renderCenter(tab){
    for (const b of $('helpTabs').children) b.classList.toggle('on', b.dataset.ht === tab);
    const B = $('bookBody'), t = this.app.isTouch, g = this.app.game, inGame = this.app.view === 'game';
    if (tab === 'now'){
      const a = inGame ? this.advice() : null;
      B.innerHTML = `<div class="help-now">${a ? `<div class="now-card"><div class="k">Teď udělej</div><div class="t">${esc(a.text || 'Nikam nespěchej')}</div><ul class="how-list">${(HOW[a.howKey] || HOW.idle)(t).map(([i, h]) => `<li>${ic(i)}<span>${h}</span></li>`).join('')}</ul>
        <div class="help-actions">${a.target || a.pay ? `<button class="btn primary" id="hcGo">${ic('nav')}Doveď mě tam</button>` : ''}<button class="btn" id="hcRec">${ic('book')}Celý recept</button></div></div>` :
        `<div class="now-card"><div class="k">Jak začít</div><div class="t">Spusť Příběh nebo Volnou hru</div><ul class="how-list"><li>${ic('play')}<span><b>Příběh</b> tě provede krok za krokem.</span></li><li>${ic('stall')}<span><b>Volná hra</b> je bez úkolů – jen ty, stánek a zákazníci.</span></li></ul></div>`}
        <div class="now-card" style="background:rgba(255,255,255,.04);border-color:var(--line)"><div class="k" style="color:var(--muted)">Jak funguje nápověda</div><ul class="how-list">
          <li>${ic('target')}<span>Panel <b>Teď udělej</b> vlevo nahoře ti vždy ukazuje <b>další krok</b>.</span></li>
          <li>${ic('nav')}<span>Žlutá šipka ve scéně (a na kraji obrazovky) ukazuje, <b>kam jít</b>. Tlačítko <b>Doveď mě</b> tě tam dovede samo.</span></li>
          <li>${ic('bulb')}<span>Když se zasekneš, hra ti sama poradí. Jak často, nastavíš v <b>Nastavení → Hra a nápověda</b>.</span></li></ul>
          <div class="help-actions"><button class="btn" id="hcTour">${ic('play')}Ukaž mi obrazovku</button></div></div></div>`;
      $('hcGo')?.addEventListener('click', () => { this.closeCenter(); this.go(); });
      $('hcRec')?.addEventListener('click', () => this.renderCenter('recipes'));
      $('hcTour').onclick = () => { this.closeCenter(); setTimeout(() => this.app.tour?.start(), 200); };
    } else if (tab === 'recipes'){
      const menu = g?.menu || Object.keys(RECIPES); const cur = inGame ? this.advice()?.plan?.type : null;
      B.innerHTML = `<div class="recipes">${Object.entries(RECIPES).map(([k, r]) => `<div class="recipe${menu.includes(k) ? '' : ' off'}" ${k === cur ? 'style="border-color:var(--gold)"' : ''}><h3>${ic(ITEM_IC[k])}${r.name}<small>${MENU[k].price.toFixed(2).replace('.', ',')} €${menu.includes(k) ? '' : ' · zatím ne'}</small></h3><ol>${r.steps.map(s => `<li>${s}</li>`).join('')}</ol></div>`).join('')}</div>`;
    } else if (tab === 'controls'){
      const row = (i, k, b, s) => `<div>${i ? ic(i) : `<span class="keys">${k}</span>`}<span><b>${b}</b><span>${s}</span></span></div>`;
      B.innerHTML = t ? `<div class="ctrl-grid">
          ${row('touch', '', 'Levý palec', 'Joystick – chůze. Polož palec kamkoli do levé části.')}
          ${row('view', '', 'Pravá strana', 'Táhni prstem = rozhlížení')}
          ${row('target', '', 'Ťuknutí na stroj', 'Hoťák k němu sám dojde')}
          ${row('hand', '', 'Žluté tlačítko', 'Použít. U nalévání ho drž.')}
          ${row('chat', '', 'Bublina', 'Promluvit si s tátou')}
          ${row('refresh', '', 'Lis', 'Krouž prstem v kroužku vpravo')}
          ${row('help', '', 'Otazník nahoře', 'Tahle nápověda')}
          ${row('pause', '', 'Pauza', 'Nastavení a odchod do menu')}</div>` :
        `<div class="ctrl-grid">
          ${row('', '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', 'Chůze', 'Shift = běh')}
          ${row('mouse', '', 'Myš', 'Rozhlížení – nejdřív klikni do scény')}
          ${row('', '<kbd>E</kbd>', 'Použít', 'Nebo levé tlačítko. U nalévání drž.')}
          ${row('', '<kbd>1</kbd>–<kbd>7</kbd>', 'Další volby', 'Dip, poleva, …')}
          ${row('', '<kbd>T</kbd>', 'Mluvit', 'Promluvit si s tátou')}
          ${row('', '<kbd>X</kbd>', 'Vyhodit', 'Zahodí věc z ruky')}
          ${row('', '<kbd>H</kbd>', 'Nápověda', 'Tohle okno')}
          ${row('', '<kbd>R</kbd>', 'Recepty', '')}
          ${row('', '<kbd>G</kbd>', 'Doveď mě', 'Hoťák sám dojde, kam má')}
          ${row('', '<kbd>V</kbd>', 'Kamera', '1. / 3. osoba')}
          ${row('', '<kbd>Esc</kbd>', 'Pauza', '')}
          ${row('refresh', '', 'Lis', 'Klikni a krouž myší dokola')}</div>`;
    } else {
      B.innerHTML = `<div class="faq-search">${ic('search')}<input id="faqQ" type="text" placeholder="Hledat… (např. drobné, lis, táta)"></div><div class="faq" id="faqList"></div>`;
      const draw = q => { const n = q.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const list = FAQ.filter(f => !n || (f.q + ' ' + f.a + ' ' + (f.tags || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(n));
        $('faqList').innerHTML = list.length ? list.map((f, i) => `<details><summary>${ic('chev')}${f.q}</summary><div class="ans">${f.a}${f.act ? `<br><button class="btn small" data-fa="${FAQ.indexOf(f)}">${f.act[0]}</button>` : ''}</div></details>`).join('') : '<div class="empty">Nic jsem nenašel. Zkus jiné slovo.</div>'; };
      $('faqQ').oninput = e => draw(e.target.value); draw('');
      $('faqList').onclick = e => { const b = e.target.closest('[data-fa]'); if (b) FAQ[+b.dataset.fa].act[1](this); };
    }
  }
}

const FAQ = [
  { q: 'Co mám dělat jako první?', tags: 'zacatek start', a: 'Sleduj panel <b>Teď udělej</b> vlevo nahoře – vždy ti řekne další krok. Žlutá šipka ukáže, kam jít, a tlačítko <b>Doveď mě</b> tě tam dovede.', act: ['Ukaž mi obrazovku', h => { h.closeCenter(); setTimeout(() => h.app.tour?.start(), 200); }] },
  { q: 'Jak udělám churros?', tags: 'recept lis fritéza', a: '1) Zapni fritézu. 2) Naplň lis těstem. 3) Toč pákou a v zelené ustřihni. 4) Vytáhni z fritézy v zelené. 5) Vysyp do cukru. 6) Dej do kornoutku a přidej dip.', act: ['Otevřít recepty', h => h.renderCenter('recipes')] },
  { q: 'Lis nejde / nic neteče', tags: 'lis testo', a: 'Lis potřebuje <b>těsto</b> (Naplnit) a <b>horký olej</b> ve fritéze (zapni ji a počkej na 180 °C). Pak toč pákou dokola – na PC myší, na mobilu prstem v kroužku vpravo.' },
  { q: 'Jak funguje kasa?', tags: 'kasa platit markovat karta terminal', a: 'Naklikej na tlačítkách zboží všechno, co je v objednávce zákazníka (odškrtává se to). Omyl smažeš tlačítkem <b>Storno</b>. Pak zvol <b>HOTOVĚ</b>, nebo <b>KARTOU</b>, podle toho, co zákazník drží v ruce. Kartou se otevře terminál: potvrď částku zeleným ✓ a počkej na SCHVÁLENO. Někdy chce PIN, někdy karta neprojde a zákazník zkusí jinou.' },
  { q: 'Jak dostanu lepší recenze a odznaky?', tags: 'recenze hvezdicky hodnoceni odznak odznaky medaile', a: 'Nejvíc záleží na jídle: smaž a peč do <b>zelené zóny</b>, spálené a syrové porce dostanou nejvýš 2 hvězdičky. Hvězdu ubere i hodně dlouhé čekání. Odznaky dostaneš samy od sebe a přehled najdeš v menu a v pauze pod <b>Odznaky a recenze</b>.' },
  { q: 'Jak vrátit drobné na kase?', tags: 'kasa platit penize drobne', a: 'Po stisku <b>HOTOVĚ</b> se otevře šuplík. Klikej na bankovky a mince. Nahoře vidíš <b>Máš vrátit</b> a <b>Vracíš</b> – až jsou stejné, zmáčkni <b>Hotovo</b>. Omylem přidanou minci vrátíš kliknutím na ni v řádku.' },
  { q: 'Zákazník odešel naštvaný', tags: 'zakaznik trpelivost', a: 'Každý zákazník má trpělivost (zelený proužek na lístku). Když dojde, odejde. Vyplatí se nejdřív obsloužit toho, komu proužek dochází.' },
  { q: 'Jak vyjdu ze stánku na náměstí?', tags: 'dvere venku', a: 'Dveře jsou <b>vlevo</b> ve stánku. Podívej se na ně a zmáčkni Použít.' },
  { q: 'Kde je táta a co umí?', tags: 'tata dawid', a: 'Táta Dawid stojí vpravo ve stánku. Když se na něj podíváš, můžeš mu říct, ať vaří s tebou, nebo ať doplní vitrínu. Kasu obsluhuje jen ve chvíli, kdy <b>ty připravuješ objednávku</b>. Jinak zákazníky kasíruješ ty.' },
  { q: 'Hra se seká', tags: 'lag fps pomale grafika', a: 'Otevři <b>Nastavení → Grafika</b> a zmáčkni <b>Vybrat za mě</b>, nebo vyber nižší možnost (třeba Vyvážená nebo Nízká).', act: ['Otevřít nastavení grafiky', h => { h.closeCenter(); h.app.hooks.openSettings?.('gfx'); }] },
  { q: 'Jak zapnu nejlepší grafiku?', tags: 'raytracing extreme ultra grafika', a: 'V <b>Nastavení → Grafika</b> vyber <b>Extrémní</b> nebo <b>Extrémní + odrazy</b>. Odrazy na mokré dlažbě fungují jako ray tracing přímo v prohlížeči (screen-space). Potřebuješ silné herní PC.', act: ['Otevřít nastavení grafiky', h => { h.closeCenter(); h.app.hooks.openSettings?.('gfx'); }] },
  { q: 'Tlačítka jsou moc malá / velká', tags: 'velikost ui', a: 'V <b>Nastavení → Ovládání</b> posuň <b>Velikost rozhraní</b>.', act: ['Otevřít nastavení', h => { h.closeCenter(); h.app.hooks.openSettings?.('controls'); }] },
  { q: 'Nechci, aby mi hra radila', tags: 'napoveda vypnout', a: 'V <b>Nastavení → Hra a nápověda</b> přepni Nápovědu na <b>Vypnutá</b>.' },
  { q: 'Jak se uloží můj postup?', tags: 'ulozit ucet', a: 'Hra ukládá sama. S účtem v cloudu se postup přenáší mezi zařízeními, bez účtu zůstává v tomhle prohlížeči. Kód uložení najdeš v <b>Nastavení → Účet</b>.' },
];

// =====================================================================================
// Guided tour (coach marks over the real HUD)
// =====================================================================================
export class Tour {
  constructor(app){ this.app = app; $('tourNext').onclick = () => this.step(1); $('tourSkip').onclick = () => this.end(); }
  steps(){
    const t = this.app.isTouch;
    const S = [
      ['#stats', 'Tvůj stánek', 'Tady vidíš peníze a kolik lidí jsi obsloužil.'],
      ['#objective', 'Teď udělej', 'Nejdůležitější místo! Vždy ti řekne <b>další krok</b>. <b>Doveď mě</b> tě tam dovede a <b>Jak na to?</b> vysvětlí, co přesně zmáčknout.'],
      ['#orders', 'Objednávky', 'Každý zákazník má svůj lístek: co chce a jak dlouho ještě počká.'],
      ['#held', 'Co držíš', 'Tady vidíš, co máš v ruce a co tomu ještě chybí. Koš to vyhodí.'],
      [t ? '#mUse' : '#cross', t ? 'Tlačítko Použít' : 'Zaměřovač', t ? 'Ťukni na stroj a pak zmáčkni tohle tlačítko. U nalévání ho drž.' : 'Podívej se na stroj – kroužek zežloutne. Pak zmáčkni <kbd>E</kbd>.'],
      ['#hudHelp', 'Nápověda', 'Když si nevíš rady, zmáčkni otazník' + (t ? '.' : ' nebo <kbd>H</kbd>.') + ' Najdeš tam recepty, ovládání a odpovědi na časté otázky.'],
    ];
    return S.filter(([sel]) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  }
  start(){ this.list = this.steps(); if (!this.list.length) return; this.i = -1; this.wasRunning = !!this.app.game?.running; if (this.app.game) this.app.game.running = false; this.app.hooks.openOverlay(); $('tour').classList.remove('hidden'); this.step(1); }
  step(d){
    this.i += d; if (this.i >= this.list.length) return this.end();
    const [sel, title, text] = this.list[this.i], el = document.querySelector(sel), r = el.getBoundingClientRect(), pad = 8;
    const hole = $('tourHole'); Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    $('tourStep').textContent = `Krok ${this.i + 1} z ${this.list.length}`; $('tourTitle').textContent = title; $('tourText').innerHTML = text;
    $('tourNext').textContent = this.i === this.list.length - 1 ? 'Rozumím!' : 'Dál';
    const card = $('tourCard'), cw = card.offsetWidth || 320, ch = card.offsetHeight || 170, W = innerWidth, H = innerHeight;
    let x = r.right + 16, y = r.top; if (x + cw > W - 10) x = r.left - cw - 16; if (x < 10){ x = Math.min(W - cw - 10, Math.max(10, r.left)); y = r.bottom + 16; if (y + ch > H - 10) y = r.top - ch - 16; }
    card.style.left = Math.max(10, x) + 'px'; card.style.top = Math.max(10, Math.min(H - ch - 10, y)) + 'px';
  }
  end(){ $('tour').classList.add('hidden'); localStorage.setItem('uh_tour_seen', '1'); this.app.hooks.closeOverlay(); if (this.app.game && this.wasRunning) this.app.game.running = true; }
}
