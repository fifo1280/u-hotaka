// Text-to-speech: ElevenLabs Multilingual (best quality, user key) or browser neural voices (free)
import { loadPuter, puterSignedIn } from './ai.js';
const LOCALE = { de: 'de-DE', pl: 'pl-PL', cs: 'cs-CZ', en: 'en-GB' };
// ElevenLabs premade multilingual voices
const EL_VOICES = {
  m: ['pNInz6obpgDQGcFmaJgB', 'ErXwobaYiN019PkySvjV', 'TxGEwnwwXmhgSBRPu9Vd', 'VR6AewLTigWG4xSOukaG', 'yoZ06aMxZJJ28mfd3POQ'],
  f: ['21m00Tcm4TlvDq8rzpWZ', 'EXAVITQu4vr4xnSDxMaL', 'MF3mGyEYCl7XYWbV9V6O', 'AZnzlk1XvdvUeBnXmlld', 'XB0fDUnXU5powFXDhCwa'],
};
let voices = [];
function loadVoices(){ voices = speechSynthesis?.getVoices?.() || []; }
if ('speechSynthesis' in window){ loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

function scoreVoice(v){
  const n = v.name.toLowerCase(); let s = 0;
  if (/natural|neural|online/.test(n)) s += 10;   // Edge neural voices
  if (/google/.test(n)) s += 6;
  if (/premium|enhanced|siri/.test(n)) s += 7;
  if (v.localService === false) s += 2;
  return s;
}
function browserVoice(lang, female, seed){
  const loc = LOCALE[lang];
  let list = voices.filter(v => v.lang?.replace('_', '-').toLowerCase().startsWith(loc.slice(0, 2)));
  if (!list.length) return null;
  const isF = n => /female|frau|woman|zofia|paulina|katja|hedda|vlasta|agnieszka|libby|sonia|amala|seraphina|marketa|zuzana|ewa|maja|anna|petra/i.test(n);
  const isM = n => !/female/i.test(n) && /\bmale|mann|marek|antonin|conrad|killian|ryan|thomas|jakub|daniel|stefan|krzysztof/i.test(n);
  const gendered = list.filter(v => female ? isF(v.name) : isM(v.name));
  if (gendered.length) list = gendered;
  list.sort((a, b) => scoreVoice(b) - scoreVoice(a));
  const top = list.filter(v => scoreVoice(v) === scoreVoice(list[0]));
  return top[seed % top.length];
}

const cache = new Map(); let puterChecked = 0;
let current = null;
export const TTS = {
  settings: null,
  stop(){ try { speechSynthesis.cancel(); } catch {} if (current){ current.pause(); current = null; } },
  puterOK: false,
  async speak(text, lang, prof = {}){
    const s = this.settings; if (!s || s.tts === 'off' || !text) return;
    const vol = s.voiceVol ?? 1;
    if (s.tts === 'puter'){
      try {
        if (!puterChecked || Date.now() - puterChecked > 60000){ this.puterOK = await puterSignedIn(); puterChecked = Date.now(); }
        if (this.puterOK){
          const p = await loadPuter();
          const male = ['onyx', 'ash', 'echo', 'verse', 'ballad'], fem = ['nova', 'shimmer', 'coral', 'sage', 'fable'];
          const pool = prof.female ? fem : male, voice = prof.voice || pool[(prof.seed || 0) % pool.length];
          const LNAME = { de: 'German', pl: 'Polish', cs: 'Czech', en: 'English' }[lang] || 'English';
          const mood = prof.mood || (prof.female ? 'warm, friendly, lively' : 'natural, relaxed, a bit gruff and cheerful');
          const key = voice + '|' + lang + '|' + text;
          let a = cache.get(key);
          if (!a){
            a = await Promise.race([p.ai.txt2speech(text, { provider: 'openai', model: 'gpt-4o-mini-tts', voice, response_format: 'mp3',
              instructions: `Speak ${LNAME} like a native speaker at a busy Christmas market. Voice: ${mood}. Natural rhythm, light emotion, not robotic, not too slow.` }), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 9000))]);
            cache.set(key, a);
          }
          const el = a.cloneNode ? new Audio(a.src) : a; el.volume = vol; current = el;
          await el.play();
          return new Promise(res => { el.onended = res; el.onerror = res; setTimeout(res, 20000); });
        }
      } catch (e){ console.warn('Puter TTS failed, falling back', e); this.puterOK = false; puterChecked = Date.now(); }
    }
    if (s.tts === 'elevenlabs' && s.elKey){
      try {
        const pool = EL_VOICES[prof.female ? 'f' : 'm']; const vid = prof.elVoice || pool[(prof.seed || 0) % pool.length];
        const key = vid + '|' + text;
        let url = cache.get(key);
        if (!url){
          const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${vid}?output_format=mp3_44100_128`, {
            method: 'POST', headers: { 'xi-api-key': s.elKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
            body: JSON.stringify({ text, model_id: s.elModel || 'eleven_multilingual_v2', language_code: lang, voice_settings: { stability: .45, similarity_boost: .8, style: .35, use_speaker_boost: true } }),
          });
          if (!r.ok) throw new Error('EL ' + r.status);
          url = URL.createObjectURL(await r.blob()); cache.set(key, url);
        }
        const a = new Audio(url); a.volume = vol; current = a;
        await a.play();
        return new Promise(res => { a.onended = res; a.onerror = res; });
      } catch (e){ console.warn('ElevenLabs failed, falling back', e); }
    }
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LOCALE[lang]; const v = browserVoice(lang, prof.female, prof.seed || 0); if (v) u.voice = v;
    u.pitch = prof.pitch ?? (prof.female ? 1.1 : .95); u.rate = prof.rate ?? 1.02; u.volume = vol;
    return new Promise(res => { u.onend = res; u.onerror = res; speechSynthesis.speak(u); setTimeout(res, 12000); });
  },
};
