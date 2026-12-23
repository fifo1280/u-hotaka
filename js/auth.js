// Accounts + cloud save. Uses Firebase (Auth + Firestore) when js/firebase-config.js is filled in,
// otherwise falls back to local accounts on this device + export/import save codes.
import { firebaseConfig } from './firebase-config.js';
import { mergeProgress } from './progress.js';

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
let fb = null; // {auth, db, mods}
const LS_USERS = 'uh_users', LS_SESSION = 'uh_session', LS_SAVE = 'uh_save_';

async function sha(s){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }

export const Auth = {
  user: null, cloud: false,
  async init(){
    if (firebaseConfig && firebaseConfig.apiKey){
      try {
        const [app, auth, fs] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')]);
        const a = app.initializeApp(firebaseConfig);
        fb = { auth: auth.getAuth(a), db: fs.getFirestore(a), A: auth, F: fs };
        this.cloud = true;
        await new Promise(res => { const un = auth.onAuthStateChanged(fb.auth, u => { un(); if (u) this.user = { uid: u.uid, name: u.displayName || u.email.split('@')[0], email: u.email }; res(); }); });
        return;
      } catch (e){ console.warn('Firebase unavailable, using local accounts', e); }
    }
    const s = JSON.parse(localStorage.getItem(LS_SESSION) || 'null'); if (s) this.user = s;
  },
  modeText(){ return this.cloud ? 'Cloudové účty (Firebase) – postup se synchronizuje mezi zařízeními.' : 'Lokální účty (tento prohlížeč). Pro synchronizaci mezi zařízeními vyplň js/firebase-config.js, nebo použij Export/Import kódu v Nastavení → Účet.'; },
  async register(name, email, pass){
    email = email.trim().toLowerCase();
    if (this.cloud){
      const c = await fb.A.createUserWithEmailAndPassword(fb.auth, email, pass);
      if (name) await fb.A.updateProfile(c.user, { displayName: name });
      this.user = { uid: c.user.uid, name: name || email.split('@')[0], email }; return this.user;
    }
    const users = JSON.parse(localStorage.getItem(LS_USERS) || '{}');
    if (users[email]) throw new Error('Účet s tímto e-mailem už existuje.');
    users[email] = { name: name || email.split('@')[0], hash: await sha(email + ':' + pass), uid: 'local_' + (await sha(email)).slice(0, 16) };
    localStorage.setItem(LS_USERS, JSON.stringify(users));
    return this.login(email, pass);
  },
  async login(email, pass){
    email = email.trim().toLowerCase();
    if (this.cloud){
      let c;
      try { c = await fb.A.signInWithEmailAndPassword(fb.auth, email, pass); }
      catch (e){   // v10.21: an account made on this device while cloud login was broken (v10.13–v10.19) becomes a cloud account
        const lu = JSON.parse(localStorage.getItem(LS_USERS) || '{}')[email];
        if (!lu || lu.hash !== await sha(email + ':' + pass)) throw e;
        try { c = await fb.A.createUserWithEmailAndPassword(fb.auth, email, pass); if (lu.name) await fb.A.updateProfile(c.user, { displayName: lu.name }); } catch { throw e; }
      }
      this.user = { uid: c.user.uid, name: c.user.displayName || email.split('@')[0], email }; return this.user;
    }
    const users = JSON.parse(localStorage.getItem(LS_USERS) || '{}'); const u = users[email];
    if (!u || u.hash !== await sha(email + ':' + pass)) throw new Error('Špatný e-mail nebo heslo.');
    this.user = { uid: u.uid, name: u.name, email }; localStorage.setItem(LS_SESSION, JSON.stringify(this.user)); return this.user;
  },
  guest(){ this.user = { uid: 'guest', name: 'Host', email: '' }; localStorage.setItem(LS_SESSION, JSON.stringify(this.user)); },
  async logout(){ if (this.cloud && fb) await fb.A.signOut(fb.auth); this.user = null; localStorage.removeItem(LS_SESSION); },
  // merge two saves: index = union (max count), story = furthest evening, contacts = union, rest from the newer one
  merge(a, b){
    if (!a) return b || null; if (!b) return a;
    const nw = (a.updated || 0) >= (b.updated || 0) ? a : b, old = nw === a ? b : a;
    const r = { ...old, ...nw };
    r.index = { ...(old.index || {}) };
    for (const [k, v] of Object.entries(nw.index || {})){ const p = r.index[k]; r.index[k] = p ? { n: Math.max(p.n || 0, v.n || 0), first: Math.min(p.first || Infinity, v.first || Infinity) } : v; }
    const sa = a.story || { day: 0 }, sb = b.story || { day: 0 };
    r.story = { ...sa, ...sb, day: Math.max(sa.day || 0, sb.day || 0), done: !!(sa.done || sb.done) };
    const seen = new Set();
    r.contacts = [...(a.contacts || []), ...(b.contacts || [])].filter(c => { const k = c.t + '|' + c.name; if (seen.has(k)) return false; seen.add(k); return true; }).sort((x, y) => x.t - y.t);
    mergeProgress(r, a, b);
    r.updated = Math.max(a.updated || 0, b.updated || 0);
    return r;
  },
  // v10.21: progress saved on this device under a local account while cloud login was broken (v10.13–v10.19)
  async legacy(email){
    if (!email) return null; const k = LS_SAVE + 'local_' + (await sha(email.trim().toLowerCase())).slice(0, 16);
    const s = JSON.parse(localStorage.getItem(k) || 'null'); return s ? { k, s } : null;
  },
  // money/reputation come from whichever save earned the most, so a reset save never wins over real progress
  keepBest(r, ...saves){ const best = saves.filter(Boolean).reduce((a, b) => (b.money || 0) > (a.money || 0) ? b : a, r); if (r && best !== r){ r.money = best.money; if (best.rep != null) r.rep = best.rep; } return r; },
  status: { state: 'local', at: 0, err: '' },   // local | saving | cloud | error
  onStatus: null,
  _st(state, err = ''){ this.status = { state, at: Date.now(), err }; this.onStatus?.(this.status); },
  isCloudUser(){ return !!(this.cloud && fb && this.user && this.user.uid !== 'guest' && fb.auth.currentUser); },
  async load(){
    if (!this.user) return null;
    const local = JSON.parse(localStorage.getItem(LS_SAVE + this.user.uid) || 'null');
    if (this.isCloudUser()){
      try {
        const d = await fb.F.getDoc(fb.F.doc(fb.db, 'saves', this.user.uid)), lg = await this.legacy(this.user.email), cd = d.exists() ? d.data() : null;
        let merged = this.merge(this.merge(local, lg && lg.s), cd); if (lg) merged = this.keepBest(merged, local, lg.s, cd);   // only for the one-time migration – money can legitimately go down later
        // v10.22 one-time repair per device: v10.20 could overwrite the cloud with a fresh guest save – the bigger amount
        // still cached on this device (or in the cloud) wins once
        const fixK = 'uh_fix22_' + this.user.uid; if (!localStorage.getItem(fixK) && merged){ merged = this.keepBest(merged, local, cd, lg && lg.s, JSON.parse(localStorage.getItem(LS_SAVE + 'legacy_' + this.user.uid) || 'null')); localStorage.setItem(fixK, '1'); }
        this.synced = true;
        if (lg && merged){ localStorage.setItem(LS_SAVE + 'legacy_' + this.user.uid, JSON.stringify(lg.s)); localStorage.removeItem(lg.k); }   // migrated once (a backup copy stays)
        if (merged){ localStorage.setItem(LS_SAVE + this.user.uid, JSON.stringify(merged)); if (!d.exists() || JSON.stringify(d.data()) !== JSON.stringify(merged)) this._push(merged); else this._st('cloud'); }
        return merged;
      } catch (e){ console.warn(e); this._st('error', e.code || e.message); this.synced = false; }
    }
    return local;
  },
  // a guest's progress is carried over into the account on login / registration
  adoptGuest(save){
    const g = JSON.parse(localStorage.getItem(LS_SAVE + 'guest') || 'null'); if (!g || !this.user || this.user.uid === 'guest') return save;
    const m = this.keepBest(this.merge(save, g), save, g); localStorage.removeItem(LS_SAVE + 'guest'); return m;
  },
  _t: 0, _pending: null,
  _push(data){
    this._pending = null; clearTimeout(this._t); this._st('saving');
    return fb.F.setDoc(fb.F.doc(fb.db, 'saves', this.user.uid), JSON.parse(JSON.stringify(data)))
      .then(() => this._st('cloud'))
      .catch(e => { console.warn(e); this._st('error', e.code || e.message); });
  },
  save(data, now = false){
    if (!this.user) return; data.updated = Date.now();
    localStorage.setItem(LS_SAVE + this.user.uid, JSON.stringify(data));
    if (!this.isCloudUser()) return this._st('local');
    if (this.synced === false) return this._st('error', 'cloud nenačten');   // v10.22: never overwrite the cloud before it was read once
    this._pending = data; clearTimeout(this._t);
    if (now) return this._push(data);
    this._st('saving'); this._t = setTimeout(() => this._pending && this._push(this._pending), 800);
  },
  flush(){ if (this._pending && this.isCloudUser()) this._push(this._pending); },
  exportCode(data){ return btoa(unescape(encodeURIComponent(JSON.stringify(data)))); },
  importCode(code){ return JSON.parse(decodeURIComponent(escape(atob(code.trim())))); },
};
