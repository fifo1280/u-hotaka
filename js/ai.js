// AI-driven customers via the Claude API (user supplies their own key in settings)
import { LANG_NAMES, itemText } from './dialogue.js';

let client = null, clientKey = null;
async function getClient(key){
  if (client && clientKey === key) return client;
  const { default: Anthropic } = await import('https://esm.sh/@anthropic-ai/sdk');
  client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
  clientKey = key; return client;
}

const SCHEMA = {
  type: 'object',
  properties: {
    say: { type: 'string', description: 'What the customer says out loud, in their own language. 1-2 short sentences.' },
    cs: { type: 'string', description: 'Czech translation of "say".' },
    mood: { type: 'integer', description: 'Mood change from -3 (furious) to 3 (delighted).' },
    leave: { type: 'boolean', description: 'true if the customer storms off / walks away now.' },
    change_order: { type: 'string', description: 'If the customer changes their order, one of: churros, churros:nutella, churros:cokolada, churros:bila, churros:oreo, churros:karamel, poffertjes:cukr, poffertjes:nutella, poffertjes:jahody, apfelkrapfen, kakao. Otherwise empty string.' },
  },
  required: ['say', 'cs', 'mood', 'leave', 'change_order'],
  additionalProperties: false,
};

function systemPrompt(c){
  if (c.system) return c.system;   // non-customer characters (dad) bring their own prompt
  return `You are role-playing a customer at a Christmas-market stall in Görlitz (Untermarkt, Saxony, Germany) in a cosy video game.
The stall is called "U Hoťáka" and sells churros (with sugar, dips: chocolate, white chocolate, Nutella, Oreo, caramel), poffertjes (mini pancakes), Apfelkrapfen (apple fritters) and hot chocolate.
It is run by two Poles: young Hoťák (the player, behind the counter) and his father Dawid Kazimierski.

Your character: ${c.name}, ${c.look.female ? 'woman' : 'man'}, age group ${c.look.age}. Personality: ${c.persona}.
You speak ONLY ${LANG_NAMES[c.lang]} (even if the player writes in another language – you may show you understood).
Your current order: ${c.order.map(it => itemText('en', it)).join(' + ')}. Current mood (−5..5): ${c.moodScore.toFixed(1)}.
Rules: stay in character, keep replies short and spoken (max ~25 words), be funny and human. If the player insults you, react realistically for your personality (offended, laughing it off, or insulting back mildly). Never break character or mention being an AI.
Always also give an accurate Czech translation in "cs".`;
}

export const aiReady = s => s.aiOn && (s.aiProvider === 'claude' ? !!s.aiKey : s.aiProvider === 'local' ? localReady() : s.aiProvider === 'puter' ? puterOK : s.aiProvider === 'chrome' ? chromeOK : true);
// which engine answers in "auto" mode right now (for the settings / status line)
export function autoEngine(){ return chromeOK ? 'chrome' : engine ? 'local' : (Date.now() - lastFree > FREE_GAP ? 'free' : 'offline'); }

// ---- Chrome built-in AI (Gemini Nano, runs on the device): free, unlimited, no account
let chromeOK = false, chromeBase = null;
export async function chromeCheck(){
  try {
    const LM = globalThis.LanguageModel; if (!LM) return 'none';
    const a = await LM.availability({ expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] });
    if (a === 'available'){ chromeOK = true; return a; }
    return a;   // 'downloadable' | 'downloading' | 'unavailable'
  } catch { return 'none'; }
}
export async function chromeDownload(onProgress){
  const LM = globalThis.LanguageModel; if (!LM) throw new Error('no LanguageModel');
  chromeBase = await LM.create({ monitor(m){ m.addEventListener('downloadprogress', e => onProgress?.(e.loaded)); } });
  chromeOK = true; return true;
}
async function chromeReply(c, playerText){
  const LM = globalThis.LanguageModel; if (!LM || !chromeOK) throw new Error('chrome ai off');
  if (!c._lm){ c._lm = await LM.create({ initialPrompts: [{ role: 'system', content: systemPrompt(c) + JSON_HINT }], temperature: .9, topK: 40 }); }
  const txt = await Promise.race([c._lm.prompt(playerText, { responseConstraint: SCHEMA }), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 20000))]);
  return clean(txt);
}

// ---- local provider: a small open model running in the browser on the user's own GPU (WebLLM / WebGPU) – free, unlimited, no key
export const LOCAL_MODELS = { fast: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', smart: 'Qwen2.5-3B-Instruct-q4f16_1-MLC' };
let LOCAL_MODEL = LOCAL_MODELS.fast; export const setLocalModel = k => { LOCAL_MODEL = LOCAL_MODELS[k] || LOCAL_MODELS.fast; };
let engine = null, loading = null, chain = Promise.resolve();
export const localSupported = () => !!navigator.gpu;
export const localReady = () => !!engine;
export function preloadLocal(onProgress){
  if (engine) return Promise.resolve(engine);
  if (!loading){
    loading = (async () => {
      const web = await import('https://esm.run/@mlc-ai/web-llm');
      engine = await web.CreateMLCEngine(LOCAL_MODEL, { initProgressCallback: p => onProgress?.(p) });
      return engine;
    })();
    loading.catch(e => { console.warn('local AI failed', e); loading = null; });
  }
  return loading;
}
function localReply(c, playerText){
  if (!engine) throw new Error('local model not ready');
  c.aiHistory = c.aiHistory || [];
  c.aiHistory.push({ role: 'user', content: playerText });
  const sys = systemPrompt(c) + '\nReply with ONE JSON object only, no markdown: {"say": string (in your language), "cs": string (Czech translation), "mood": integer -3..3, "leave": boolean, "change_order": string ("" if none)}.';
  const run = async () => {
    const r = await engine.chat.completions.create({ messages: [{ role: 'system', content: sys }, ...c.aiHistory.slice(-8)], temperature: .8, max_tokens: 200 });
    const txt = r.choices?.[0]?.message?.content || '';
    let data; try { const m = txt.match(/\{[\s\S]*\}/); data = JSON.parse(m ? m[0] : txt); } catch { data = { say: txt.replace(/[{}"]/g, '').slice(0, 200), cs: '', mood: 0, leave: false, change_order: '' }; }
    data.say = String(data.say || '').slice(0, 300); data.cs = String(data.cs || ''); data.mood = Math.max(-3, Math.min(3, parseInt(data.mood) || 0)); data.leave = !!data.leave; data.change_order = String(data.change_order || '');
    if (!data.say) throw new Error('empty');
    c.aiHistory.push({ role: 'assistant', content: JSON.stringify(data) });
    return data;
  };
  const p = chain.then(run, run); chain = p.catch(() => {}); return p;
}

// ---- Puter provider: free, no API key, strong cloud models (user signs into a free Puter account once; usage is billed to that user's free allowance, not to the game)
let puterP = null;
export function loadPuter(){
  if (window.puter) return Promise.resolve(window.puter);
  if (!puterP) puterP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://js.puter.com/v2/'; s.onload = () => res(window.puter); s.onerror = () => { puterP = null; rej(new Error('puter load')); }; document.head.appendChild(s); });
  return puterP;
}
export const puterSignedIn = async () => { try { const p = await loadPuter(); return !!(await p.auth.isSignedIn()); } catch { return false; } };
export async function puterSignIn(){ const p = await loadPuter(); await p.auth.signIn(); return p.auth.isSignedIn(); }
async function puterReply(settings, c, playerText){
  const p = await loadPuter();
  if (!(await p.auth.isSignedIn())) throw new Error('puter not signed in');
  c.aiHistory = c.aiHistory || [];
  c.aiHistory.push({ role: 'user', content: playerText });
  const sys = systemPrompt(c) + '\nReply with ONE JSON object only, no markdown: {"say": string, "cs": string (Czech translation), "mood": integer -3..3, "leave": boolean, "change_order": string ("" if none, otherwise e.g. "churros:nutella", "poffertjes:jahody", "kakao")}.';
  const r = await Promise.race([p.ai.chat([{ role: 'system', content: sys }, ...c.aiHistory.slice(-10)], { model: settings.puterModel || 'gpt-4o-mini', temperature: .9, max_tokens: 300 }), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000))]);
  let txt = r?.message?.content ?? r?.text ?? String(r);
  if (Array.isArray(txt)) txt = txt.map(b => b.text || '').join('');
  const m = String(txt).match(/\{[\s\S]*\}/); const data = JSON.parse(m ? m[0] : txt);
  data.say = String(data.say || '').slice(0, 300); data.cs = String(data.cs || ''); data.mood = Math.max(-3, Math.min(3, parseInt(data.mood) || 0)); data.leave = !!data.leave; data.change_order = String(data.change_order || '');
  if (!data.say) throw new Error('empty');
  c.aiHistory.push({ role: 'assistant', content: JSON.stringify(data) });
  return data;
}
let puterOK = false; export const setPuterOK = v => { puterOK = v; };

// free provider: Pollinations text API (no key, no account, OpenAI-compatible)
const FREE_GAP = 46000; let lastFree = 0;
async function freeReply(c, playerText){
  if (Date.now() - lastFree < FREE_GAP) throw new Error('free rate limit');
  lastFree = Date.now();
  c.aiHistory = c.aiHistory || [];
  c.aiHistory.push({ role: 'user', content: playerText });
  const sys = systemPrompt(c) + '\nReply with ONE JSON object only, no markdown: {"say": string, "cs": string (Czech translation), "mood": integer -3..3, "leave": boolean, "change_order": string ("" if none, otherwise e.g. "churros:nutella", "poffertjes:jahody", "kakao")}.';
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch('https://text.pollinations.ai/openai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
      body: JSON.stringify({ model: 'openai', messages: [{ role: 'system', content: sys }, ...c.aiHistory.slice(-10)], temperature: .9, private: true, response_format: { type: 'json_object' } }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(); const txt = j.choices?.[0]?.message?.content || '';
    const m = txt.match(/\{[\s\S]*\}/); const data = JSON.parse(m ? m[0] : txt);
    data.say = String(data.say || '').slice(0, 300); data.cs = String(data.cs || ''); data.mood = Math.max(-3, Math.min(3, parseInt(data.mood) || 0)); data.leave = !!data.leave; data.change_order = String(data.change_order || '');
    if (!data.say) throw new Error('empty');
    c.aiHistory.push({ role: 'assistant', content: JSON.stringify(data) });
    return data;
  } finally { clearTimeout(to); }
}

const JSON_HINT = '\nReply with ONE JSON object only, no markdown: {"say": string (in your language), "cs": string (Czech translation), "mood": integer -3..3, "leave": boolean, "change_order": string ("" if none)}.';
function clean(txt){
  const m = String(txt).match(/\{[\s\S]*\}/); const data = JSON.parse(m ? m[0] : txt);
  data.say = String(data.say || '').slice(0, 300); data.cs = String(data.cs || ''); data.mood = Math.max(-3, Math.min(3, parseInt(data.mood) || 0)); data.leave = !!data.leave; data.change_order = String(data.change_order || '');
  if (!data.say) throw new Error('empty'); return data;
}
export async function aiReply(settings, c, playerText){
  if (settings.aiProvider === 'auto' || settings.aiProvider === 'chrome'){
    if (chromeOK) try { return await chromeReply(c, playerText); } catch (e){ console.warn('chrome ai', e); }
    if (engine) return localReply(c, playerText);
    if (settings.aiProvider === 'auto') return freeReply(c, playerText);   // throws when rate-limited → game uses its offline brain
    throw new Error('chrome ai unavailable');
  }
  if (settings.aiProvider === 'local') return localReply(c, playerText);
  if (settings.aiProvider === 'puter') return puterReply(settings, c, playerText);
  if (settings.aiProvider !== 'claude') return freeReply(c, playerText);
  const cl = await getClient(settings.aiKey);
  c.aiHistory = c.aiHistory || [];
  c.aiHistory.push({ role: 'user', content: playerText });
  const params = {
    model: settings.aiModel || 'claude-opus-5-5',
    max_tokens: 1024,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    system: systemPrompt(c),
    messages: c.aiHistory,
  };
  let res;
  // server-side fallback on refusals (Opus 5.5 / Sonnet 5.5), plain request for others
  if (/opus-5-5|sonnet-5-5/.test(params.model)) res = await cl.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
  else res = await cl.messages.create(params);
  if (res.stop_reason === 'refusal') throw new Error('refusal');
  const txt = res.content.filter(b => b.type === 'text').map(b => b.text).join('');
  const data = JSON.parse(txt);
  c.aiHistory.push({ role: 'assistant', content: txt });
  return data;
}

// Ask the model to voice the opening order line (keeps game-chosen order deterministic)
export async function aiOrderLine(settings, c){
  return aiReply(settings, c, `[Game: you just reached the counter. Greet and order exactly: ${c.order.map(it => itemText('en', it)).join(' + ')}. Do not change the order.]`);
}
