// Accounts + cloud save. Uses Firebase (Auth + Firestore) when js/firebase-config.js is filled in,
// otherwise falls back to local accounts on this device + export/import save codes.
import { firebaseConfig } from './firebase-config.js';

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
  modeText(){ return this.cloud ? '☁️ Cloudové účty (Firebase) – postup se synchronizuje mezi zařízeními.' : '💾 Lokální účty (tento prohlížeč). Pro synchronizaci mezi zařízeními vyplň js/firebase-config.js, nebo použij Export/Import kódu v Nastavení → Účet.'; },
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
    if (this.cloud){ const c = await fb.A.signInWithEmailAndPassword(fb.auth, email, pass); this.user = { uid: c.user.uid, name: c.user.displayName || email.split('@')[0], email }; return this.user; }
    const users = JSON.parse(localStorage.getItem(LS_USERS) || '{}'); const u = users[email];
    if (!u || u.hash !== await sha(email + ':' + pass)) throw new Error('Špatný e-mail nebo heslo.');
    this.user = { uid: u.uid, name: u.name, email }; localStorage.setItem(LS_SESSION, JSON.stringify(this.user)); return this.user;
  },
  guest(){ this.user = { uid: 'guest', name: 'Host', email: '' }; localStorage.setItem(LS_SESSION, JSON.stringify(this.user)); },
  async logout(){ if (this.cloud && fb) await fb.A.signOut(fb.auth); this.user = null; localStorage.removeItem(LS_SESSION); },
  async load(){
    if (!this.user) return null;
    const local = JSON.parse(localStorage.getItem(LS_SAVE + this.user.uid) || 'null');
    if (this.cloud && fb && this.user.uid !== 'guest'){
      try { const d = await fb.F.getDoc(fb.F.doc(fb.db, 'saves', this.user.uid)); if (d.exists()){ const remote = d.data(); if (!local || (remote.updated || 0) >= (local.updated || 0)) return remote; } } catch (e){ console.warn(e); }
    }
    return local;
  },
  _t: 0,
  save(data){
    if (!this.user) return; data.updated = Date.now();
    localStorage.setItem(LS_SAVE + this.user.uid, JSON.stringify(data));
    if (this.cloud && fb && this.user.uid !== 'guest'){ clearTimeout(this._t); this._t = setTimeout(() => fb.F.setDoc(fb.F.doc(fb.db, 'saves', this.user.uid), JSON.parse(JSON.stringify(data))).catch(console.warn), 1500); }
  },
  exportCode(data){ return btoa(unescape(encodeURIComponent(JSON.stringify(data)))); },
  importCode(code){ return JSON.parse(decodeURIComponent(escape(atob(code.trim())))); },
};
