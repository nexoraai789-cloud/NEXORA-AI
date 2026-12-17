/*
  NEXORA AI — cloud storage adapter for AI Studio (window.NexoraCloud)
  ---------------------------------------------------------------------------
  Two modes:
    cloud  Firebase Auth + Firestore + Storage (when cloud-config.js is filled)
    local  A browser-only demo fallback. NOT secure and NOT shared.

  Collections:
    assistants/{id}  private assistant record (owner + site owner only)
    shared/{shareId} public profile shown on a share link

  Storage:
    assistants/{uid}/{assistantId}/{file}
*/
(function () {
  'use strict';

  const CFG = window.NEXORA_CONFIG || {};
  const FB = CFG.firebase || {};
  const OWNER_EMAIL = String(CFG.ownerEmail || 'nexoraai789@gmail.com').toLowerCase();
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const LOCAL_KEY = 'nexora.studio.v1';
  const EMAIL_KEY = 'nexora.studio.email';
  const REQUIRED = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'appId'];

  let mode = 'local';
  let fb = null;
  let user = null;
  let initPromise = null;
  const authListeners = new Set();

  function isConfigured() {
    return REQUIRED.every((k) => FB[k] && String(FB[k]).trim() && !/^YOUR_/i.test(String(FB[k]).trim()));
  }

  function emitAuth() {
    const current = currentUser();
    authListeners.forEach((fn) => { try { fn(current); } catch (error) { /* ignore */ } });
  }

  function currentUser() {
    if (mode === 'cloud' && fb) return fb.auth.currentUser || null;
    return null;
  }

  function isOwner(u) {
    const account = u === undefined ? currentUser() : u;
    return mode === 'cloud' && !!account && String(account.email || '').toLowerCase() === OWNER_EMAIL;
  }

  function randId(prefix) {
    let body = '';
    try {
      const bytes = new Uint8Array(9);
      crypto.getRandomValues(bytes);
      body = Array.from(bytes).map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 12);
    } catch (error) {
      body = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    }
    return (prefix ? prefix + '-' : '') + body;
  }

  function now() { return new Date().toISOString(); }

  function safeName(name) {
    return String(name || 'file').replace(/[^\w.\-()\s]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 120) || 'file';
  }

  function publicFields(a) {
    return {
      shareId: a.shareId,
      name: a.name || 'Untitled assistant',
      persona: a.persona || '',
      personaLabel: a.personaLabel || '',
      task: a.task || '',
      taskLabel: a.taskLabel || '',
      modelId: a.modelId || '',
      modelName: a.modelName || '',
      provider: a.provider || '',
      greeting: a.greeting || '',
      starterPrompts: Array.isArray(a.starterPrompts) ? a.starterPrompts.slice(0, 4) : [],
      ownerId: a.ownerId || '',
      updatedAt: a.updatedAt || now()
    };
  }

  /* ------------------------------- local mode ------------------------------ */
  function readLocal() {
    try {
      const raw = window.localStorage.getItem(LOCAL_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (error) { return []; }
  }
  function writeLocal(list) {
    try { window.localStorage.setItem(LOCAL_KEY, JSON.stringify(list)); return true; }
    catch (error) { throw new Error('This browser storage is full or blocked. Remove a few files or use cloud mode.'); }
  }
  function cleanLocalRefs(refs) {
    return (Array.isArray(refs) ? refs : []).map((r) => ({
      id: r.id || randId('f'), name: r.name || 'file', size: Number(r.size || 0),
      type: r.type || '', text: String(r.text || '').slice(0, 6000), path: r.path || '',
      extraction: r.extraction || (r.text ? 'ready' : 'unavailable')
    }));
  }

  const Local = {
    async save(input) {
      const list = readLocal();
      const index = input.id ? list.findIndex((a) => a.id === input.id) : -1;
      const existing = index >= 0 ? list[index] : null;
      const record = {
        id: input.id || randId('a'),
        ownerId: 'local',
        ownerEmail: 'local-demo',
        name: input.name || 'Untitled assistant',
        persona: input.persona || '',
        personaLabel: input.personaLabel || '',
        task: input.task || '',
        taskLabel: input.taskLabel || '',
        instructions: input.instructions || '',
        greeting: input.greeting || '',
        starterPrompts: Array.isArray(input.starterPrompts) ? input.starterPrompts.slice(0, 4) : [],
        modelId: input.modelId || '',
        modelName: input.modelName || '',
        provider: input.provider || '',
        references: cleanLocalRefs(input.references),
        shared: !!(existing && existing.shared && input.shared !== false),
        shareId: (existing && existing.shareId) || input.shareId || '',
        createdAt: (existing && existing.createdAt) || now(),
        updatedAt: now()
      };
      if (index >= 0) list[index] = record; else list.unshift(record);
      writeLocal(list);
      return record;
    },
    async listMine() { return readLocal().slice().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))); },
    async listAll() { return this.listMine(); },
    async get(id) { return readLocal().find((a) => a.id === id) || null; },
    async remove(id) { writeLocal(readLocal().filter((a) => a.id !== id)); return true; },
    async share(id) {
      const list = readLocal();
      const index = list.findIndex((a) => a.id === id);
      if (index < 0) throw new Error('Assistant not found.');
      if (!list[index].shareId) list[index].shareId = randId('s');
      list[index].shared = true;
      list[index].updatedAt = now();
      writeLocal(list);
      return list[index].shareId;
    },
    async unshare(id) {
      const list = readLocal();
      const index = list.findIndex((a) => a.id === id);
      if (index < 0) throw new Error('Assistant not found.');
      list[index].shared = false;
      list[index].updatedAt = now();
      writeLocal(list);
      return true;
    },
    async getShared(shareId) {
      const found = readLocal().find((a) => a.shared && a.shareId === shareId);
      return found ? publicFields(found) : null;
    },
    async downloadUrl() { return ''; }
  };

  /* ------------------------------- cloud mode ------------------------------ */
  async function loadFirebase() {
    if (fb) return fb;
    const [appMod, authMod, fsMod, stMod] = await Promise.all([
      import(SDK + 'firebase-app.js'),
      import(SDK + 'firebase-auth.js'),
      import(SDK + 'firebase-firestore.js'),
      import(SDK + 'firebase-storage.js')
    ]);
    const app = appMod.initializeApp(FB);
    fb = {
      app: app,
      authMod: authMod,
      fsMod: fsMod,
      stMod: stMod,
      auth: authMod.getAuth(app),
      db: fsMod.getFirestore(app),
      storage: stMod.getStorage(app)
    };
    authMod.onAuthStateChanged(fb.auth, (account) => { user = account; emitAuth(); });
    return fb;
  }

  async function uploadNewRefs(assistantId, uid, refs, onProgress) {
    const out = [];
    const list = Array.isArray(refs) ? refs : [];
    for (let i = 0; i < list.length; i += 1) {
      const ref = list[i];
      if (!ref.file) {
        out.push({
          id: ref.id || randId('f'), name: ref.name || 'file', size: Number(ref.size || 0), type: ref.type || '',
          path: ref.path || '', text: String(ref.text || '').slice(0, 6000), extraction: ref.extraction || (ref.text ? 'ready' : 'unavailable')
        });
        continue;
      }
      const path = 'assistants/' + uid + '/' + assistantId + '/' + randId('f') + '-' + safeName(ref.name);
      const storageRef = fb.stMod.ref(fb.storage, path);
      if (onProgress) onProgress(Math.round((i / list.length) * 100), ref.name);
      await fb.stMod.uploadBytes(storageRef, ref.file, { contentType: ref.type || 'application/octet-stream' });
      out.push({
        id: ref.id || randId('f'), name: ref.name || 'file', size: Number(ref.size || 0), type: ref.type || '',
        path: path, text: String(ref.text || '').slice(0, 6000), extraction: ref.extraction || (ref.text ? 'ready' : 'unavailable')
      });
    }
    if (onProgress) onProgress(100, '');
    return out;
  }

  async function deleteStoragePaths(paths) {
    for (const p of paths || []) {
      if (!p) continue;
      try { await fb.stMod.deleteObject(fb.stMod.ref(fb.storage, p)); } catch (error) { /* already gone */ }
    }
  }

  const Cloud = {
    async save(input, options) {
      const account = currentUser();
      if (!account) throw new Error('Sign in is required to save to the cloud.');
      const id = input.id || randId('a');
      const existingSnap = input.id ? await fb.fsMod.getDoc(fb.fsMod.doc(fb.db, 'assistants', id)) : null;
      const existing = existingSnap && existingSnap.exists() ? existingSnap.data() : null;
      if (existing && existing.ownerId !== account.uid && !isOwner(account)) throw new Error('You cannot edit this assistant.');
      const refs = await uploadNewRefs(id, account.uid, input.references, options && options.onProgress);
      const record = {
        id: id,
        ownerId: existing ? existing.ownerId : account.uid,
        ownerEmail: existing ? existing.ownerEmail : (account.email || ''),
        name: input.name || 'Untitled assistant',
        persona: input.persona || '',
        personaLabel: input.personaLabel || '',
        task: input.task || '',
        taskLabel: input.taskLabel || '',
        instructions: input.instructions || '',
        greeting: input.greeting || '',
        starterPrompts: Array.isArray(input.starterPrompts) ? input.starterPrompts.slice(0, 4) : [],
        modelId: input.modelId || '',
        modelName: input.modelName || '',
        provider: input.provider || '',
        references: refs,
        shared: !!(existing && existing.shared && input.shared !== false),
        shareId: (existing && existing.shareId) || input.shareId || '',
        createdAt: (existing && existing.createdAt) || now(),
        updatedAt: now()
      };
      await fb.fsMod.setDoc(fb.fsMod.doc(fb.db, 'assistants', id), record);
      await deleteStoragePaths(options && options.removedPaths);
      if (record.shared && record.shareId) {
        await fb.fsMod.setDoc(fb.fsMod.doc(fb.db, 'shared', record.shareId), publicFields(record));
      }
      return record;
    },
    async listMine() {
      const account = currentUser();
      if (!account) throw new Error('Sign in is required.');
      const snap = await fb.fsMod.getDocs(fb.fsMod.query(fb.fsMod.collection(fb.db, 'assistants'), fb.fsMod.where('ownerId', '==', account.uid)));
      return snap.docs.map((d) => d.data()).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    },
    async listAll() {
      if (!isOwner()) throw new Error('Owner access only.');
      const snap = await fb.fsMod.getDocs(fb.fsMod.collection(fb.db, 'assistants'));
      return snap.docs.map((d) => d.data()).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    },
    async get(id) {
      const snap = await fb.fsMod.getDoc(fb.fsMod.doc(fb.db, 'assistants', id));
      if (!snap.exists()) return null;
      const rec = snap.data();
      const account = currentUser();
      if (!account || (rec.ownerId !== account.uid && !isOwner(account))) throw new Error('You do not have access to this assistant.');
      return rec;
    },
    async remove(id) {
      const rec = await this.get(id);
      if (!rec) throw new Error('Assistant not found.');
      await deleteStoragePaths((rec.references || []).map((r) => r.path));
      if (rec.shareId) await fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, 'shared', rec.shareId));
      await fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, 'assistants', id));
      return true;
    },
    async share(id) {
      const rec = await this.get(id);
      if (!rec) throw new Error('Assistant not found.');
      const shareId = rec.shareId || randId('s');
      const account = currentUser();
      if (rec.ownerId !== account.uid && !isOwner(account)) throw new Error('You do not have access to this assistant.');
      const updated = Object.assign({}, rec, { shareId: shareId, shared: true, updatedAt: now() });
      await fb.fsMod.setDoc(fb.fsMod.doc(fb.db, 'assistants', id), { shareId: shareId, shared: true, updatedAt: updated.updatedAt }, { merge: true });
      await fb.fsMod.setDoc(fb.fsMod.doc(fb.db, 'shared', shareId), publicFields(updated));
      return shareId;
    },
    async unshare(id) {
      const rec = await this.get(id);
      if (!rec) throw new Error('Assistant not found.');
      if (rec.shareId) await fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, 'shared', rec.shareId));
      await fb.fsMod.setDoc(fb.fsMod.doc(fb.db, 'assistants', id), { shared: false, updatedAt: now() }, { merge: true });
      return true;
    },
    async getShared(shareId) {
      if (!shareId) return null;
      const snap = await fb.fsMod.getDoc(fb.fsMod.doc(fb.db, 'shared', shareId));
      if (!snap.exists()) return null;
      const data = snap.data();
      data.shareId = shareId;
      return data;
    },
    async downloadUrl(path) {
      if (!path) return '';
      try { return await fb.stMod.getDownloadURL(fb.stMod.ref(fb.storage, path)); } catch (error) { return ''; }
    }
  };

  /* ---------------------------------- init --------------------------------- */
  async function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      if (!isConfigured()) { mode = 'local'; return { mode: 'local' }; }
      try {
        await loadFirebase();
        mode = 'cloud';
        return { mode: 'cloud' };
      } catch (error) {
        console.error('NEXORA cloud init failed, using local mode.', error);
        mode = 'local';
        return { mode: 'local', error: error };
      }
    })();
    return initPromise;
  }

  function onAuth(callback) {
    authListeners.add(callback);
    try { callback(currentUser()); } catch (error) { /* ignore */ }
    return () => authListeners.delete(callback);
  }

  async function signInWithGoogle() {
    if (mode !== 'cloud' || !fb) throw new Error('Cloud mode is not configured.');
    const provider = new fb.authMod.GoogleAuthProvider();
    const result = await fb.authMod.signInWithPopup(fb.auth, provider);
    return result.user;
  }

  async function sendSignInLink(email) {
    if (mode !== 'cloud' || !fb) throw new Error('Cloud mode is not configured.');
    const clean = String(email || '').trim();
    if (!/^\S+@\S+\.\S+$/.test(clean)) throw new Error('Enter a valid email address.');
    const actionCodeSettings = {
      url: window.location.origin + window.location.pathname + '?signin=email',
      handleCodeInApp: true
    };
    await fb.authMod.sendSignInLinkToEmail(fb.auth, clean, actionCodeSettings);
    try { window.localStorage.setItem(EMAIL_KEY, clean); } catch (error) { /* ignore */ }
    return true;
  }

  async function completeEmailLink(email) {
    if (mode !== 'cloud' || !fb) return null;
    const href = window.location.href;
    if (!fb.authMod.isSignInWithEmailLink(fb.auth, href)) return null;
    let mail = email || '';
    if (!mail) { try { mail = window.localStorage.getItem(EMAIL_KEY) || ''; } catch (error) { /* ignore */ } }
    if (!mail) mail = window.prompt('Enter the email address that received the sign-in link.') || '';
    if (!mail) throw new Error('Email address is required to finish sign-in.');
    const result = await fb.authMod.signInWithEmailLink(fb.auth, mail, href);
    try { window.localStorage.removeItem(EMAIL_KEY); } catch (error) { /* ignore */ }
    try {
      const url = new URL(window.location.href);
      ['signin', 'oobCode', 'apiKey', 'mode', 'lang', 'tenantId'].forEach((k) => url.searchParams.delete(k));
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (error) { /* ignore */ }
    return result.user;
  }

  async function signOut() {
    if (mode === 'cloud' && fb) await fb.authMod.signOut(fb.auth);
    emitAuth();
  }

  const pick = (cloudFn, localFn) => function () {
    const args = arguments;
    return mode === 'cloud' ? cloudFn.apply(Cloud, args) : localFn.apply(Local, args);
  };

  window.NexoraCloud = {
    get ownerEmail() { return OWNER_EMAIL; },
    get mode() { return mode; },
    isConfigured: isConfigured,
    init: init,
    onAuth: onAuth,
    currentUser: currentUser,
    isOwner: isOwner,
    signInWithGoogle: signInWithGoogle,
    sendSignInLink: sendSignInLink,
    completeEmailLink: completeEmailLink,
    signOut: signOut,
    save: pick(Cloud.save, Local.save),
    listMine: pick(Cloud.listMine, Local.listMine),
    listAll: pick(Cloud.listAll, Local.listAll),
    get: pick(Cloud.get, Local.get),
    remove: pick(Cloud.remove, Local.remove),
    share: pick(Cloud.share, Local.share),
    unshare: pick(Cloud.unshare, Local.unshare),
    getShared: pick(Cloud.getShared, Local.getShared),
    downloadUrl: pick(Cloud.downloadUrl, Local.downloadUrl),
    newId: randId
  };
})();
