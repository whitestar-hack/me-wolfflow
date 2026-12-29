'use strict';
// Tableau de bord privé. Ce code est public, les données non : elles arrivent chiffrées (NaCl) et ne s'ouvrent
// qu'avec la clé de cet appareil, elle-même protégée par le mot de passe de Timothée.
const ALINE = 'f_wB-KIQ_Kq3Mw5l8qfhgw044mQHbWDcrlDYtN6O_l4', REPO = 'whitestar-hack/me-wolfflow';
const E = new TextEncoder(), D = new TextDecoder(), K = 'me-appareil', P = 'me-attente';
const b = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const d = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const $ = s => document.querySelector(s), app = $('#app');
function h(t, p = {}, ...enfants) {
  const e = document.createElement(t);
  for (const [k, v] of Object.entries(p || {})) {
    if (v == null || v === false) continue;
    if (k === 'c') e.style.setProperty('--c', v); else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat(9).filter(x => x != null && x !== false)); return e;
}
const TRACES = { accueil: 'M3 11l9-7 9 7v9H3zM10 20v-6h4v6', mails: 'M3 6h18v12H3zM3 7l9 7 9-7', devoirs: 'M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM9 9h6M9 13h6', agenda: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', taches: 'M4 6l2 2 3-4M4 14l2 2 3-4M13 7h7M13 15h7', sites: 'M12 3a9 9 0 100 18 9 9 0 000-18M3 12h18M12 3c5 6 5 12 0 18M12 3c-5 6-5 12 0 18', routines: 'M17 3l3 3-3 3M20 6H8a4 4 0 00-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 004-4v-1', coffre: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', verrou: 'M9 4H4v16h5M14 8l4 4-4 4M18 12H9', notes: 'M5 4h14v10l-6 6H5zM19 14h-6v6M8 9h8M8 13h3', reponses: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5', maj: 'M20 11a8 8 0 10-2 6M20 5v6h-6' };
function icone(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', TRACES[n]); s.append(p); return s; }
let minuteur; function dis(t) { const a = $('#annonce'); a.textContent = t; a.classList.add('vu'); clearTimeout(minuteur); minuteur = setTimeout(() => a.classList.remove('vu'), 4500); }
const lire = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const derive = (mdp, sel) => scrypt.scrypt(E.encode(mdp.normalize('NFKC')), sel, 32768, 8, 1, 32);
const pause = ms => new Promise(r => setTimeout(r, ms));
const lienSur = u => /^https?:\/\//i.test(u || '') ? u : null;
const texteLie = t => (t || '').split(/(https?:\/\/[^\s<>"]+)/).map((x, i) => i % 2 ? h('a', { href: x, target: '_blank', rel: 'noopener noreferrer' }, x) : x);

let secrete = null, cle = null, S = null, page = 'accueil', attente = [], coffreCle = null, coffreFin, actif = Date.now(), panneReseau = false, monId = '';
let filtreMail = 'faire', filtreTache = 'ouvertes', moisVu = new Date(), jourVu = iso(new Date()), vueAgenda = 'jour', caches = new Set(), ouverts = new Set();
function iso(x) { return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }
const jourDe = s => { const [a, m, j] = s.split('-'); return new Date(a, m - 1, j); };
const dit = s => { const n = Math.round((jourDe(s) - jourDe(iso(new Date()))) / 864e5); return n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : n === -1 ? 'hier' : jourDe(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };
const quand = t => { const x = new Date(t * 1000); return iso(x) === iso(new Date()) ? x.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };

// ---------- appli ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });
const enAppli = () => matchMedia('(display-mode: standalone)').matches, surAndroid = /Android/i.test(navigator.userAgent);
let invite = null;
const aideAppli = h('p', { class: 'doux petit', hidden: true, role: 'status' }, 'Ouvre le menu de ton navigateur, puis choisis « Installer » ou « Ajouter à… », « Écran d\'accueil ».');
const boutonAppli = h('button', { type: 'button', onclick: async () => {
  if (!invite) { aideAppli.hidden = false; return; }
  const i = invite; invite = null; i.prompt(); const c = await i.userChoice; if (c.outcome !== 'accepted') aideAppli.hidden = false; montreAppli();
} }, "Installer l'appli");
function montreAppli() { boutonAppli.hidden = enAppli() || !(invite || surAndroid); if (boutonAppli.hidden) aideAppli.hidden = true; }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; montreAppli(); });
addEventListener('appinstalled', () => { invite = null; boutonAppli.hidden = aideAppli.hidden = true; dis("Appli installée. Ouvre-la depuis ton écran d'accueil."); });
montreAppli();

// ---------- empreinte ----------
// La clé de l'appareil est chiffrée une seconde fois avec un secret que le téléphone ne rend qu'après l'empreinte
// (WebAuthn, extension PRF). Le mot de passe reste toujours valable.
const F = 'me-empreinte', alea = n => crypto.getRandomValues(new Uint8Array(n));
let empreintePossible = false, demandeEnCours = false; // le code du téléphone peut masquer la page pendant la demande
if (window.PublicKeyCredential) PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(v => { empreintePossible = v; if (v && S && page === 'accueil' && !occupe()) dessine(); }).catch(() => { });
const cleEmpreinte = async r => new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...E.encode('me-empreinte-1'), ...new Uint8Array(r)])));
async function demandeEmpreinte(id, sel) {
  const c = await navigator.credentials.get({ publicKey: { challenge: alea(32), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id }], userVerification: 'required', timeout: 60000, extensions: { prf: { eval: { first: sel } } } } });
  const r = c.getClientExtensionResults().prf?.results?.first; if (!r) throw new Error('prf'); return cleEmpreinte(r);
}
async function activeEmpreinte() {
  if (demandeEnCours) return; demandeEnCours = true;
  try {
    const sel = alea(32), c = await navigator.credentials.create({ publicKey: { challenge: alea(32), rp: { id: location.hostname, name: 'Mon tableau de bord' }, user: { id: alea(16), name: 'Mon tableau de bord', displayName: 'Mon tableau de bord' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, timeout: 60000, extensions: { prf: { eval: { first: sel } } } } });
    const id = new Uint8Array(c.rawId), r = c.getClientExtensionResults().prf?.results?.first, k = r ? await cleEmpreinte(r) : await demandeEmpreinte(id, sel);
    if (!secrete) return; const n = nacl.randomBytes(24);
    localStorage.setItem(F, JSON.stringify({ id: b(id), sel: b(sel), n: b(n), z: b(nacl.secretbox(secrete, n, k)) })); actif = Date.now(); dis('Empreinte activée. Elle servira à la prochaine ouverture.'); dessine();
  } catch (e) { dis(e.name === 'NotAllowedError' ? 'Annulé : rien n\'a changé.' : 'Ce navigateur ne permet pas d\'ouvrir avec l\'empreinte. Garde ton mot de passe.'); }
  finally { demandeEnCours = false; }
}
function blocEmpreinte() {
  if (lire(F) || lire('me-empreinte-non')) return null;
  const non = h('button', { class: 'nu', onclick: () => { localStorage.setItem('me-empreinte-non', '1'); dessine(); } }, empreintePossible ? 'Non merci' : 'Masquer');
  if (!empreintePossible) return surAndroid ? h('section', { class: 'bloc' }, h('h2', {}, 'Empreinte indisponible ici'), h('p', { class: 'doux petit corps' }, "Ce navigateur ne la propose pas. Essaie avec Chrome, et vérifie qu'une empreinte et un code de verrouillage sont réglés sur ton téléphone."), h('div', { class: 'actions' }, non)) : null;
  return h('section', { class: 'bloc' }, h('h2', {}, "Ouvrir avec l'empreinte"), h('p', { class: 'doux petit corps' }, "Plus besoin de taper ton mot de passe sur cet appareil. Le code de déverrouillage du téléphone marchera aussi."), h('div', { class: 'actions' }, h('button', { class: 'fort', onclick: activeEmpreinte }, "Activer l'empreinte"), non));
}
function boutonEmpreinte(m) {
  const a = lire(F); if (!a) return null;
  const go = h('button', { class: 'fort', type: 'button', onclick: async e => {
    if (demandeEnCours) return; demandeEnCours = true; go.disabled = true; m.textContent = '';
    try {
      const s = nacl.secretbox.open(d(a.z), d(a.n), await demandeEmpreinte(d(a.id), d(a.sel)));
      if (!s || b(nacl.box.keyPair.fromSecretKey(s).publicKey) !== lire(K).pub) throw new Error('clé');
      secrete = s; actif = Date.now(); charge(true);
    } catch { go.disabled = false; if (e.isTrusted) m.textContent = "L'empreinte n'a pas marché. Réessaie ou utilise ton mot de passe."; }
    finally { demandeEnCours = false; }
  } }, "Ouvrir avec l'empreinte");
  return go;
}

// ---------- notifications ----------
const notifPossible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!S.vapid;
const notifActive = () => { const f = enAttente('notif', monId); return f ? !!f.sub : (S.notif || []).includes(monId); };
async function activeNotif() {
  try {
    if (await Notification.requestPermission() !== 'granted') { dis('Notifications refusées. Tu peux les autoriser dans les réglages du navigateur.'); return dessine(); }
    const r = await navigator.serviceWorker.ready, v = d(S.vapid); let a = await r.pushManager.getSubscription();
    if (a && b(new Uint8Array(a.options.applicationServerKey || [])) !== S.vapid) { await a.unsubscribe(); a = null; }
    a ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: v });
    if (await ordre({ a: 'notif', id: monId, sub: a.toJSON() }, { dit: 'notifications' })) dis("C'est envoyé. Une notification d'essai arrive.");
  } catch { dis('Ce navigateur ne permet pas les notifications. Essaie avec Chrome.'); }
}
async function coupeNotif() {
  try { await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe(); } catch { }
  if (await ordre({ a: 'notif', id: monId, sub: null }, { dit: 'notifications' })) dis('Notifications coupées sur cet appareil.');
}
function blocNotif() {
  if (!notifPossible() || notifActive() || lire('me-notif-non')) return null; const non = Notification.permission === 'denied';
  return h('section', { class: 'bloc' }, h('h2', {}, 'Notifications'), h('p', { class: 'doux petit corps' }, non ? "Elles sont bloquées pour ce site. Autorise-les dans les réglages du navigateur, puis reviens ici." : 'Cours annulé ou modifié, et rendez-vous de ton agenda. Rien d\'autre.'),
    h('div', { class: 'actions' }, non ? null : h('button', { class: 'fort', onclick: activeNotif }, 'Activer les notifications'), h('button', { class: 'nu', onclick: () => { localStorage.setItem('me-notif-non', '1'); dessine(); } }, non ? 'Masquer' : 'Non merci')));
}

// ---------- entrée ----------
async function idAppareil(pub) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', pub))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16); }
function entree() {
  const a = lire(K); a ? ecranMdp() : ecranCreation();
}
function champMdp(nom, auto) { return h('input', { type: 'password', autocomplete: auto, 'aria-label': nom, required: true }); }
function ecranCreation() {
  const x = champMdp('Mot de passe', 'new-password'), y = champMdp('Le même mot de passe', 'new-password'), m = h('p', { class: 'rouge', role: 'alert' }), go = h('button', { class: 'fort', type: 'submit' }, 'Créer le mot de passe');
  app.replaceChildren(h('form', { class: 'entree', onsubmit: async e => {
    e.preventDefault(); if (x.value.length < 10) return m.textContent = 'Il faut au moins 10 caractères.'; if (x.value !== y.value) return m.textContent = 'Les deux mots de passe sont différents.';
    go.disabled = true; m.textContent = ''; go.textContent = 'Un instant…'; await pause(50);
    const p = nacl.box.keyPair(), sel = nacl.randomBytes(16), n = nacl.randomBytes(24), z = nacl.secretbox(p.secretKey, n, await derive(x.value, sel));
    localStorage.setItem(K, JSON.stringify({ pub: b(p.publicKey), sel: b(sel), n: b(n), z: b(z) })); secrete = p.secretKey; actif = Date.now(); charge(true);
  } }, h('h1', {}, 'Choisis ton mot de passe'), h('p', { class: 'doux' }, 'Il ouvre ton tableau de bord sur cet appareil. Personne ne peut le retrouver à ta place.'), h('label', {}, 'Mot de passe', x), h('label', {}, 'Encore une fois', y), m, go, boutonAppli, aideAppli));
}
function ecranMdp() {
  const x = champMdp('Mot de passe', 'current-password'), m = h('p', { class: 'rouge', role: 'alert' }), doigt = boutonEmpreinte(m), go = h('button', { class: doigt ? null : 'fort', type: 'submit' }, 'Ouvrir' + (doigt ? ' avec le mot de passe' : '')), nomGo = go.textContent;
  app.replaceChildren(h('form', { class: 'entree', onsubmit: async e => {
    e.preventDefault(); go.disabled = true; m.textContent = ''; go.textContent = 'Ouverture…'; await pause(50);
    const a = lire(K), s = nacl.secretbox.open(d(a.z), d(a.n), await derive(x.value, d(a.sel)));
    if (!s) { await pause(600); go.disabled = false; go.textContent = nomGo; m.textContent = 'Mot de passe incorrect.'; x.select(); return; }
    secrete = s; actif = Date.now(); charge(true);
  } }, h('h1', {}, 'Bonjour Timothée'), doigt, h('label', {}, 'Mot de passe', x), m, go, h('button', { type: 'button', class: 'nu', onclick: () => { if (confirm('Effacer cet appareil ? Il faudra choisir un nouveau mot de passe et le faire autoriser par Aline.')) { localStorage.clear(); entree(); } } }, 'Mot de passe oublié'), doigt && h('button', { type: 'button', class: 'nu', onclick: () => { localStorage.removeItem(F); entree(); } }, "Ne plus utiliser l'empreinte"), boutonAppli, aideAppli)); if (!doigt) x.focus(); else if (!manuel && !document.hidden) doigt.click(); manuel = false;
}
function ecranAutorisation() {
  const code = 'APPAREIL1.' + lire(K).pub;
  app.replaceChildren(h('div', { class: 'entree' }, h('h1', {}, 'Fais autoriser cet appareil'), h('p', { class: 'doux' }, "Envoie ce code à Aline dans votre discussion. Il n'est pas secret. Reviens ensuite ici."), h('textarea', { readonly: true, rows: '3', 'aria-label': 'Code de cet appareil' }, code),
    h('button', { class: 'fort', onclick: () => copie(code) }, 'Copier le code'), h('button', { onclick: () => charge(true) }, "C'est autorisé, ouvrir"), boutonAppli, aideAppli));
}
let manuel = false, quitte = 0; // manuel : verrouillé avec le bouton, on ne redemande pas l'empreinte aussitôt
function verrouille(e) { manuel = !!e?.isTrusted; secrete = cle = S = coffreCle = null; attente = []; document.querySelectorAll('.voile,.postit,.editeur').forEach(e => e.remove()); entree(); }
async function copie(t) { try { await navigator.clipboard.writeText(t); dis('Copié.'); } catch { dis('Copie refusée par le navigateur : sélectionne le texte à la main.'); } }

// ---------- données ----------
async function telecharge() {
  const t = Date.now(), essais = [[`https://api.github.com/repos/${REPO}/contents/d.json?ref=data&t=${t}`, { Accept: 'application/vnd.github.raw+json' }], [`https://raw.githubusercontent.com/${REPO}/data/d.json?t=${t}`, {}]];
  for (const [u, headers] of essais) try { const r = await fetch(u, { headers, cache: 'no-store' }); if (r.ok) return await r.json(); } catch { }
  throw new Error('réseau');
}
async function charge(premier) {
  if (!secrete) return;
  try {
    const r = await telecharge(); if (!secrete) return;
    const i = await idAppareil(d(lire(K).pub)), x = r.appareils[i]; if (!x) return ecranAutorisation(); monId = i;
    const o = d(x), k = nacl.box.open(o.slice(24), o.slice(0, 24), d(ALINE), secrete), z = d(r.z), t = k && nacl.secretbox.open(z.slice(24), z.slice(0, 24), k);
    if (!t) throw new Error('clé');
    cle = k; const neuf = JSON.parse(D.decode(t)); if (S && neuf.maj < S.maj) return; // une copie plus ancienne ne remplace jamais la plus récente
    S = neuf; panneReseau = false; if (premier) relitAttente();
    for (const o of attente.filter(o => S.retours[o.n])) if (!S.retours[o.n].ok) dis("Une action n'a pas marché : " + (o.dit || o.a) + '.');
    attente = attente.filter(o => !S.retours[o.n] && Date.now() - o.t0 < 1728e5); gardeAttente();
  } catch (e) {
    panneReseau = true; if (premier && !S) { app.replaceChildren(h('div', { class: 'entree' }, h('h1', {}, "Je n'arrive pas à charger tes données"), h('p', { class: 'doux' }, e.message === 'clé' ? 'Les données ne correspondent pas à cet appareil. Demande à Aline.' : 'Vérifie ta connexion, puis réessaie.'), h('button', { class: 'fort', onclick: () => charge(true) }, 'Réessayer'))); return; }
  }
  if (premier || !occupe()) dessine();
}
const occupe = () => $('.editeur') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || (document.activeElement?.closest('main') && page === 'coffre');
function gardeAttente() { const n = nacl.randomBytes(24); localStorage.setItem(P, JSON.stringify({ n: b(n), z: b(nacl.secretbox(E.encode(JSON.stringify(attente)), n, cle)) })); }
function relitAttente() { const x = lire(P), t = x && nacl.secretbox.open(d(x.z), d(x.n), cle); attente = t ? JSON.parse(D.decode(t)) : []; }
async function ordre(o, local) {
  o = { ...o, n: b(nacl.randomBytes(12)), t0: Date.now() }; const n = nacl.randomBytes(24), z = nacl.secretbox(E.encode(JSON.stringify(o)), n, cle), t = new Uint8Array(24 + z.length); t.set(n); t.set(z, 24);
  if (S.form.sonnette) sonne(S.form.sonnette, b(t)); // réveille Aline tout de suite avec l'ordre chiffré ; le formulaire reste la voie sûre
  try { await fetch(S.form.url, { method: 'POST', mode: 'no-cors', credentials: 'omit', body: new URLSearchParams({ [S.form.champ]: b(t) }) }); }
  catch { dis("Pas envoyé : vérifie ta connexion et recommence."); return false; }
  attente.push({ ...o, ...(local || {}), bloc: undefined }); gardeAttente(); dessine();
  clearTimeout(suivi); suivi = setTimeout(() => charge(), 12e3);
  setTimeout(() => S?.form.sonnette && sonne(S.form.sonnette, b(t)), 5e3); setTimeout(() => { if (attente.length) charge(); }, 3e4);
  return true;
}
let suivi;
function sonne(sujet, texte) { // MQTT 3.1.1 : connexion, un message, au revoir
  const s2 = x => { const o = E.encode(x); return [o.length >> 8, o.length & 255, ...o]; }, pq = (t, c) => { const l = []; let n = c.length; do { l.push((n & 127) | (n > 127 ? 128 : 0)); n >>= 7; } while (n); return new Uint8Array([t, ...l, ...c]); };
  for (const u of ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt']) try { const w = new WebSocket(u, 'mqtt'); w.binaryType = 'arraybuffer';
    w.onopen = () => w.send(pq(0x10, [...s2('MQTT'), 4, 2, 0, 30, ...s2('wf' + Math.random().toString(36).slice(2, 14))]));
    w.onmessage = e => { const r = new Uint8Array(e.data); if (r[0] === 0x20 && r[3] === 0) { w.send(pq(0x30, [...s2(sujet), ...E.encode(texte)])); w.send(new Uint8Array([0xe0, 0])); } setTimeout(() => w.close(), 1500); }; } catch { }
}
const enAttente = (a, id) => attente.findLast(o => o.a === a && o.id === id);
// Ce qui est affiché = dernières données + actions envoyées mais pas encore confirmées
const vue = {
  mails: () => S.mails.map(m => { const f = enAttente('mail_fait', m.id), a = enAttente('mail_aline', m.id); return { ...m, fait: f ? f.v : m.fait, aline: a ? 'demande' : m.aline, attend: !!(f || a) }; }),
  devoirs: () => S.devoirs.map(x => { const f = enAttente('devoir_fait', x.id), a = enAttente('devoir_aline', x.id); return { ...x, fait: f ? f.v : x.fait, aline: a ? 'demande' : x.aline, attend: !!f }; }),
  taches: () => [...S.taches.map(t => { const f = enAttente('tache_statut', t.id), a = enAttente('tache_aline', t.id); return { ...t, statut: f ? f.v : t.statut, aline: a ? 'demande' : t.aline, attend: !!f }; }), ...attente.filter(o => o.a === 'tache_ajout').map(o => ({ id: o.n, nom: o.nom, date: o.date, statut: 'afaire', liste: 'Orientation 2027', attend: true, neuf: true }))],
  sites: () => [...S.sites.filter(s => !enAttente('lien_retire', s.id)).map(s => { const f = enAttente('site_etat', s.id); return { ...s, actif: f ? f.v : s.actif, attend: !!f }; }), ...attente.filter(o => o.a === 'lien_ajout').map(o => ({ id: o.n, url: o.url, attend: true }))],
  routines: () => (S.routines || []).filter(r => !enAttente('routine_suppr', r.id)).map(r => { const a = enAttente('routine_actif', r.id), m = enAttente('routine_modif', r.id), l = enAttente('routine_lance', r.id), d = enAttente('routine_dossier', r.id); return { ...r, dossier: d ? d.v : r.dossier, actif: a ? a.v : r.actif, etat: m ? 'generation' : r.etat, lancee: !!l, attend: !!a }; }).concat(attente.filter(o => o.a === 'routine_genere').map(o => ({ id: o.n, desc: o.desc, etat: 'generation', jours: [], etapes: [], actif: true, neuf: true }))),
  coches: (id, date) => { const c = new Set(S.coches?.[date]?.[id] || []); for (const o of attente) if (o.a === 'routine_coche' && o.id === id && o.date === date) o.v ? c.add(o.i) : c.delete(o.i); return c; },
  notes: () => { const m = new Map(S.notes.map(n => [n.id, n])); for (const o of attente) if (o.a === 'note') o.suppr ? m.delete(o.id) : m.set(o.id, o); return [...m.values()].sort((x, y) => y.t - x.t); }
};
const COULEURS = { 'boerio.timothee@gmail.com': '#5aa9e6', 'te.roibo@gmail.com': '#e58fb1', 'boerio.timothee@wolfflow.dev': '#7ed6a5', Devoirs: '#b59cf0', Basket: '#ff7043' }, PROJETS = ['#f2c14e', '#4fc4c4', '#c5d86d', '#e07a7a', '#b9a48c'];
function couleur(s) { if (COULEURS[s]) return COULEURS[s]; const p = [...new Set(S.taches.map(t => t.liste))].sort(), i = p.indexOf(s); return i < 0 ? '#8b95a1' : PROJETS[i % PROJETS.length]; }
function evenements() {
  return [...S.agenda.map(a => ({ ...a })), ...vue.taches().filter(t => t.date && t.statut !== 'fini').map(t => ({ nom: t.nom, date: t.date, heure: '', source: t.liste, lien: t.lien })), ...vue.devoirs().map(x => ({ nom: `${matiere(x.matiere)} : ${x.texte.split('\n')[0] || 'à faire'}`, date: x.date, heure: '', source: 'Devoirs', fait: x.fait }))]
    .sort((x, y) => (x.date + x.heure).localeCompare(y.date + y.heure));
}
const MATIERES = { 'MATH EXP': ['Maths expertes', '#b59cf0'], MATHEMATIQUES: ['Maths', '#5aa9e6'], 'NUMERIQUE SC.INFORM.': ['NSI', '#4fc4c4'], BASK: ['Basket', '#f2935c'], 'ENS. SC': ['Enseignement scientifique', '#7ed6a5'], 'ED.PHYSIQUE & SPORT.': ['EPS', '#c5d86d'], 'ACCOMPAGNEMT. PERSO.': ['Accompagnement perso', '#a3adb5'], 'HISTOIRE-GEOGRAPHIE': ['Histoire-géo', '#e07a7a'], 'ENS. MORAL & CIVIQUE': ['EMC', '#e07a7a'], 'ENS CULT RELIG': ['Culture religieuse', '#b9a48c'], PHILOSOPHIE: ['Philo', '#e58fb1'], ANGLAIS: ['Anglais', '#f2c14e'], ALLEMAND: ['Allemand', '#d9a066'] };
const matiere = m => MATIERES[m]?.[0] || m.charAt(0) + m.slice(1).toLowerCase();

// ---------- écrans ----------
const PAGES = { accueil: 'Accueil', mails: 'Mails', devoirs: 'Devoirs', agenda: 'Agenda', taches: 'Tâches', routines: 'Routines', reponses: 'Réponses', sites: 'Sites', coffre: 'Coffre' };
function ouvreJour(x) { if (/^\d{4}-\d\d-\d\d$/.test(x)) { jourVu = x; vueAgenda = 'jour'; S && secrete ? (page === 'agenda' ? dessine() : va('agenda')) : page = 'agenda'; } }
const adresse = p => p === 'reponses' ? '/réponses/' : '/', pageAdresse = () => /^\/r[ée]ponses\/?$/.test(decodeURIComponent(location.pathname).normalize('NFC')) ? 'reponses' : 'accueil';
page = pageAdresse(); history.replaceState({ p: page }, '');
if (location.hash.startsWith('#jour=')) { ouvreJour(location.hash.slice(6)); history.replaceState(null, '', '/'); }
navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.jour) ouvreJour(String(e.data.jour)); }); // notification touchée
function va(p) { if (p !== page) history.pushState({ p }, '', adresse(p)); page = p; dessine(); scrollTo(0, 0); }
addEventListener('popstate', e => { page = PAGES[e.state?.p] ? e.state.p : pageAdresse(); dessine(); scrollTo(0, 0); }); // bouton retour du téléphone
function dessine() {
  if (!S || !secrete) return;
  const nb = { mails: vue.mails().filter(m => !m.fait).length, devoirs: vue.devoirs().filter(x => !x.fait).length };
  const age = Math.round((Date.now() / 1000 - S.maj) / 60), pannes = S.pannes.map(p => ({ devoirs: 'École Directe', mails: 'les mails', taches: 'ClickUp', agenda: "l'agenda", sites: 'les sites', boutons: 'les boutons', coffre: 'le coffre' })[p] || p);
  const nav = h('nav', { 'aria-label': 'Menu' }, Object.entries(PAGES).map(([k, n]) => h('button', { 'aria-current': page === k ? 'page' : null, onclick: () => va(k) }, icone(k), n, nb[k] ? h('b', {}, String(nb[k])) : null)), h('button', { class: 'verrou', onclick: verrouille }, icone('verrou'), 'Verrouiller'));
  const etat = panneReseau ? 'Hors ligne' : age < 2 ? "À jour à l'instant" : age < 60 ? `Mis à jour il y a ${age} min` : `Mis à jour ${quand(S.maj)}`;
  const tete = h('header', { class: 'tete' }, h('div', {}, h('h1', {}, page === 'accueil' ? new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase()) : PAGES[page]), h('p', { class: 'doux petit' }, etat + (attente.length ? `, ${attente.length} action${attente.length > 1 ? 's' : ''} en cours d'envoi` : ''))),
    h('div', { class: 'ligne' }, h('button', { class: 'nu', 'aria-label': 'Actualiser', onclick: async () => { await charge(); dis(panneReseau ? 'Pas de connexion.' : 'Actualisé.'); } }, icone('maj')), h('button', { class: 'nu verrou', 'aria-label': 'Verrouiller', onclick: verrouille }, icone('verrou'))));
  app.replaceChildren(h('div', { class: 'cadre' }, nav, h('main', {}, tete, pannes.length ? h('p', { class: 'avis' }, `Je n'arrive pas à lire ${pannes.join(', ')} pour le moment. Ce qui s'affiche date de la dernière lecture réussie.`) : null, ECRANS[page]()))); eventail();
}
const rien = t => h('p', { class: 'doux' }, t);
const bloc = (t, p, l, vide) => h('section', { class: 'bloc' }, h('div', { class: 'ligne' }, h('h2', { class: 'pousse' }, t), h('button', { class: 'nu petit', onclick: () => va(p), 'aria-label': `Tout voir : ${t}` }, 'Tout voir')), l.length ? h('ul', { class: 'liste' }, l) : rien(vide));
const point = s => h('span', { class: 'point', c: couleur(s), title: s });
const estControle = v => v.controle || /\bDS\b/.test(v.texte);
function ligneDevoir(v) {
  const nom = matiere(v.matiere), bascule = () => ordre({ a: 'devoir_fait', id: v.id, v: !v.fait }, { dit: 'devoir' }), k = 'devoir-' + v.id, long = v.fait && (v.texte.includes('\n') || v.texte.length > 90), o = ouverts.has(k);
  return h('li', { class: 'devoir' + (v.fait ? ' fait' : ''), c: MATIERES[v.matiere]?.[1] || '#8b95a1' },
    h('button', { class: 'rond', role: 'checkbox', 'aria-checked': String(!!v.fait), 'aria-label': `${nom}, devoir fait`, onclick: bascule }, h('span', { class: 'coche', 'aria-hidden': 'true' })),
    h('div', { class: 'pousse' }, h('div', { class: 'haut' }, h('p', { class: 'titre' }, nom), estControle(v) ? h('span', { class: 'puce controle' }, 'Contrôle') : null, h('span', { class: 'puce ' + (v.fait ? 'ok' : 'reste') }, v.fait ? 'Fait' : 'À faire')),
      h('p', { class: 'corps' }, texteLie(long && !o ? v.texte.split('\n')[0].slice(0, 90).trim() + '…' : v.texte)), v.prof ? h('p', { class: 'doux petit' }, v.prof) : null,
      ALINE_ETAT[v.aline] ? h('p', { class: 'petit etat' }, v.aline === 'fini' ? 'Aline a répondu' : ALINE_ETAT[v.aline]) : null,
      h('div', { class: 'actions' }, v.fait ? h('button', { class: 'nu', onclick: bascule }, 'Remettre à faire') : h('button', { class: 'valide', onclick: bascule }, "C'est fait"),
        !v.fait && !['demande', 'pris'].includes(v.aline) ? h('button', { onclick: () => demande(v) }, 'Demander à Aline') : null,
        boutonReponse(v.id),
        long ? h('button', { class: 'nu', onclick: () => { o ? ouverts.delete(k) : ouverts.add(k); dessine(); } }, o ? 'Réduire' : 'Lire tout') : null)));
}
const triFaits = l => [...l].sort((a, b) => !!a.fait - !!b.fait); // ce qui reste à faire d'abord
function avancee(l) {
  const n = l.filter(x => x.fait).length, r = l.length - n, b = h('span', {}); b.style.width = n / l.length * 100 + '%';
  return h('div', { class: 'avancee' }, h('div', { class: 'ligne' }, h('p', { class: 'titre pousse' }, r ? `Encore ${r} à faire` : 'Tout est fait'), h('p', { class: 'doux petit' }, `${n} sur ${l.length} faits`)), h('div', { class: 'barre', role: 'progressbar', 'aria-label': 'Devoirs faits', 'aria-valuemin': '0', 'aria-valuemax': String(l.length), 'aria-valuenow': String(n) }, b));
}
const ALINE_ETAT = { demande: 'Demandé à Aline', pris: "Aline s'en occupe", fini: "Aline l'a fait", prepare: "Aline a fait sa part : la suite est dans votre discussion", probleme: "Aline n'a pas pu : elle t'explique dans la discussion" };
const ECRANS = {
  accueil() {
    const auj = iso(new Date()), m = vue.mails().filter(m => !m.fait), t = vue.taches().filter(t => t.statut !== 'fini').sort((a, b) => (a.date || '9').localeCompare(b.date || '9')), dv = vue.devoirs().filter(x => !x.fait), ev = evenements().filter(e => e.date >= auj && S.agenda.some(a => a.source === e.source));
    const rj = routinesDu(auj);
    return h('div', { class: 'grille' }, blocEmpreinte(), blocNotif(), rj.length ? bloc('Routines du jour', 'routines', rj.map(r => h('li', {}, h('p', { class: 'titre' }, r.nom), h('p', { class: 'doux petit' }, `${r.heure ? r.heure + ', ' : ''}${vue.coches(r.id, auj).size} sur ${r.etapes.length}`))), '') : null,
      bloc('Mails à traiter', 'mails', m.slice(0, 4).map(m => h('li', {}, h('p', { class: 'titre' }, m.objet), h('p', { class: 'doux petit' }, `${m.de}, ${quand(m.t)}`))), 'Rien à traiter.'),
      bloc('Devoirs', 'devoirs', dv.slice(0, 4).map(x => h('li', {}, h('p', { class: 'titre' }, `${matiere(x.matiere)}, ${dit(x.date)}`), h('p', { class: 'doux petit' }, x.texte.split('\n')[0]))), 'Aucun devoir à venir.'),
      bloc('Tâches', 'taches', t.slice(0, 4).map(t => h('li', {}, h('p', { class: 'titre' }, t.nom), h('p', { class: t.date && t.date < auj ? 'rouge petit' : 'doux petit' }, t.date ? dit(t.date) : 'sans date'))), 'Aucune tâche ouverte.'),
      bloc('Agenda', 'agenda', ev.slice(0, 4).map(e => h('li', { class: 'ligne' }, point(e.source), h('div', { class: 'pousse' }, h('p', { class: 'titre' }, e.nom), h('p', { class: 'doux petit' }, dit(e.date) + (e.heure ? ` à ${e.heure}` : ''))))), 'Rien de prévu.'),
      notifPossible() && notifActive() ? h('div', { class: 'ligne' }, h('button', { class: 'nu petit', onclick: coupeNotif }, 'Couper les notifications')) : null);
  },
  mails() {
    const F = { faire: ['À traiter', m => !m.fait], ecole: ['École Directe', m => m.ed && !m.fait], faits: ['Faits', m => m.fait] }, l = vue.mails().filter(F[filtreMail][1]);
    return h('div', {}, h('div', { class: 'onglets' }, Object.entries(F).map(([k, [n]]) => h('button', { 'aria-pressed': String(filtreMail === k), onclick: () => { filtreMail = k; dessine(); } }, n))),
      l.length ? h('ul', { class: 'liste' }, l.map(m => { const o = ouverts.has(m.id), etat = ALINE_ETAT[m.aline];
        return h('li', { class: m.attend ? 'attend' : null }, h('div', { class: 'ligne' }, point(m.a), h('div', { class: 'pousse' }, h('p', { class: 'titre' }, m.objet), h('p', { class: 'doux petit' }, `${m.de}, ${quand(m.t)}, ${m.a}`))),
          m.resume ? h('p', { class: 'corps' }, texteLie(m.resume)) : null, m.texte ? h('p', { class: 'corps' + (m.resume ? ' doux' : '') }, texteLie(o || m.texte.length < 180 ? m.texte : m.texte.slice(0, 160).trim() + '…')) : null, etat ? h('p', { class: 'petit doux corps' }, etat) : null,
          h('div', { class: 'actions' }, h('button', { class: m.fait ? null : 'fort', onclick: () => ordre({ a: 'mail_fait', id: m.id, copies: m.copies || [], v: !m.fait, discord: m.discord }, { dit: m.objet }) }, m.fait ? 'Remettre à traiter' : "C'est fait"),
            !m.fait && !['demande', 'pris'].includes(m.aline) ? h('button', { onclick: () => demande(m) }, 'Aline, fais-le') : null, boutonReponse(m.id, ...(m.copies || [])), m.texte && m.texte.length >= 180 ? h('button', { class: 'nu', onclick: () => { o ? ouverts.delete(m.id) : ouverts.add(m.id); dessine(); } }, o ? 'Réduire' : 'Lire tout') : null, h('a', { href: lienSur(m.lien), target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir dans Gmail'))); })) : rien(filtreMail === 'faits' ? 'Aucun mail terminé.' : 'Rien à traiter ici.'));
  },
  devoirs() {
    const l = vue.devoirs(), j = [...new Set(l.map(x => x.date))];
    return h('div', {}, l.length ? avancee(l) : null, j.length ? j.map(x => { const dj = l.filter(v => v.date === x), r = dj.filter(v => !v.fait).length; return h('section', { class: 'jourdev' }, h('div', { class: 'ligne' }, h('h2', { class: 'pousse' }, 'Pour ' + dit(x)), h('span', { class: 'petit ' + (r ? 'doux' : 'vert') }, r ? `${r} à faire` : 'Tout est fait')), h('ul', { class: 'devoirs' }, triFaits(dj).map(ligneDevoir))); }) : rien('Aucun devoir à venir.'),
      h('p', { class: 'doux petit' }, S.devoirs_lus ? `École Directe lu ${quand(S.devoirs_lus)}. « C'est fait » reste ici, ton prof ne le voit pas.` : ''));
  },
  agenda() {
    const choixVue = h('div', { class: 'seg vues', role: 'group', 'aria-label': 'Affichage' }, [['jour', 'Jour'], ['semaine', 'Semaine'], ['mois', 'Mois']].map(([k, n]) => h('button', { 'aria-pressed': String(vueAgenda === k), onclick: () => { vueAgenda = k; if (k === 'mois') moisVu = jourDe(jourVu); dessine(); } }, n)));
    return h('div', {}, choixVue, vueAgenda === 'jour' ? ecranJour() : vueAgenda === 'semaine' ? ecranSemaine() : ECRANS.mois());
  },
  mois() {
    const tous = evenements(), src = [...new Set(tous.map(e => e.source))], ev = tous.filter(e => !caches.has(e.source)), deb = new Date(moisVu.getFullYear(), moisVu.getMonth(), 1), d0 = new Date(deb); d0.setDate(1 - (deb.getDay() + 6) % 7);
    const nb = Math.ceil(((deb.getDay() + 6) % 7 + new Date(deb.getFullYear(), deb.getMonth() + 1, 0).getDate()) / 7) * 7, bouge = n => { moisVu = new Date(moisVu.getFullYear(), moisVu.getMonth() + n, 1); dessine(); };
    const jours = Array.from({ length: nb }, (_, i) => new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i)), choix = ev.filter(e => e.date === jourVu);
    return h('div', {}, h('div', { class: 'onglets' }, src.map(s => h('button', { class: 'cal', c: couleur(s), 'aria-pressed': String(!caches.has(s)), onclick: () => { caches.has(s) ? caches.delete(s) : caches.add(s); dessine(); } }, point(s), s.replace('Jours fériés et autres fêtes en France', 'Jours fériés')))),
      h('div', { class: 'ligne' }, h('h2', { class: 'pousse' }, moisVu.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })), h('button', { 'aria-label': 'Mois précédent', onclick: () => bouge(-1) }, '‹'), h('button', { onclick: () => { moisVu = new Date(); jourVu = iso(moisVu); dessine(); } }, "Aujourd'hui"), h('button', { 'aria-label': 'Mois suivant', onclick: () => bouge(1) }, '›')), h('br'),
      h('div', { class: 'mois' }, ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map(x => h('span', {}, x)), jours.map(x => { const i = iso(x), l = ev.filter(e => e.date === i); return h('button', { class: 'jour' + (x.getMonth() !== moisVu.getMonth() ? ' hors' : '') + (i === iso(new Date()) ? ' auj' : ''), 'aria-pressed': String(i === jourVu), 'aria-label': `${dit(i)}, ${l.length} élément${l.length > 1 ? 's' : ''}`, onclick: () => { jourVu = i; dessine(); } }, h('i', {}, String(x.getDate())), l.slice(0, 3).map(e => h('em', { c: couleur(e.source), class: e.fait ? 'fini' : null }, e.nom))); })), h('br'),
      h('section', { class: 'bloc' }, h('h2', {}, dit(jourVu).replace(/^./, c => c.toUpperCase())), h('button', { class: 'nu petit', onclick: () => { vueAgenda = 'jour'; dessine(); scrollTo(0, 0); } }, 'Voir la journée et les cours'), choix.length ? h('ul', { class: 'liste' }, choix.map(e => h('li', { class: 'ligne' }, point(e.source), h('div', { class: 'pousse' }, h('p', { class: 'titre' + (e.fait ? ' fini' : '') }, e.nom), h('p', { class: 'doux petit' }, (e.heure ? e.heure + ', ' : '') + e.source + (e.fait ? ', fait' : ''))), lienSur(e.lien) ? h('a', { class: 'actionlien', href: e.lien, target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir') : null))) : rien('Rien ce jour-là.')));
  },
  taches() {
    const F = { ouvertes: ['Ouvertes', t => t.statut !== 'fini'], finies: ['Finies', t => t.statut === 'fini'] }, l = vue.taches().filter(F[filtreTache][1]).sort((a, b) => (a.date || '9').localeCompare(b.date || '9')), nom = h('input', { maxlength: '200', required: true }), date = h('input', { type: 'date' });
    return h('div', {}, h('form', { class: 'forme', onsubmit: e => { e.preventDefault(); if (nom.value.trim()) { nom.blur(); ordre({ a: 'tache_ajout', nom: nom.value.trim(), date: date.value || null }, { dit: nom.value }); } } }, h('div', { class: 'rang' }, h('label', {}, 'Nouvelle tâche', nom), h('label', {}, 'Pour le', date), h('button', { class: 'fort', type: 'submit' }, 'Ajouter'))),
      h('div', { class: 'onglets' }, Object.entries(F).map(([k, [n]]) => h('button', { 'aria-pressed': String(filtreTache === k), onclick: () => { filtreTache = k; dessine(); } }, n))),
      l.length ? h('ul', { class: 'liste' }, l.map(t => h('li', { class: 'ligne tache' + (t.attend ? ' attend' : '') }, h('div', { class: 'pousse' }, h('p', { class: 'titre' }, lienSur(t.lien) ? h('a', { href: t.lien, target: '_blank', rel: 'noopener noreferrer' }, t.nom) : t.nom), h('p', { class: t.date && t.date < iso(new Date()) && t.statut !== 'fini' ? 'rouge petit' : 'doux petit' }, `${t.date ? dit(t.date) : 'sans date'}, ${t.liste}`), ALINE_ETAT[t.aline] ? h('p', { class: 'petit etat' }, ALINE_ETAT[t.aline]) : null),
        !t.neuf && t.statut !== 'fini' && !['demande', 'pris'].includes(t.aline) ? h('button', { onclick: () => demande(t) }, 'Aline, fais-le') : null, boutonReponse(t.id),
        t.neuf ? null : h('div', { class: 'seg', role: 'group', 'aria-label': `Statut de ${t.nom}` }, [['afaire', 'À faire'], ['encours', 'En cours'], ['fini', 'Fini']].map(([k, n]) => h('button', { 'aria-pressed': String(t.statut === k), onclick: () => t.statut !== k && ordre({ a: 'tache_statut', id: t.id, v: k }, { dit: t.nom }) }, n)))))) : rien('Rien ici.'));
  },
  sites() {
    const url = h('input', { type: 'url', placeholder: 'https://', required: true });
    return h('div', {}, h('ul', { class: 'liste' }, vue.sites().map(s => h('li', { class: 'ligne' + (s.attend ? ' attend' : '') }, h('div', { class: 'pousse' }, h('a', { class: 'titre', href: lienSur(s.url), target: '_blank', rel: 'noopener noreferrer' }, s.url.replace(/^https?:\/\/|\/$/g, '')), h('p', { class: 'doux petit' }, s.attend ? 'Changement en cours' : s.bouton && !s.actif ? 'En pause' : s.code === 200 ? 'En ligne' : 'Ne répond pas')),
      s.bouton ? h('button', { class: 'inter', role: 'switch', 'aria-checked': String(s.actif), 'aria-label': `Activer ${s.url}`, onclick: () => { if (!s.actif || confirm(`Mettre ${s.url} en pause ? Les visiteurs verront « Ce site est en pause ».`)) ordre({ a: 'site_etat', id: s.id, v: !s.actif }, { dit: s.url }); } }) : s.retirable ? h('button', { class: 'nu', onclick: () => ordre({ a: 'lien_retire', id: s.id }, { dit: s.url }) }, 'Retirer') : null))), h('br'),
      h('form', { class: 'forme', onsubmit: e => { e.preventDefault(); url.blur(); ordre({ a: 'lien_ajout', url: url.value }, { dit: url.value }); } }, h('div', { class: 'rang deux' }, h('label', {}, 'Ajouter une adresse à surveiller', url), h('button', { class: 'fort', type: 'submit' }, 'Ajouter')), h('p', { class: 'doux petit' }, "Seuls tes sites publiés sur ton GitHub ont un interrupteur. Les autres adresses sont seulement surveillées.")));
  },
  coffre() {
    if (!coffreCle) { const x = champMdp('Phrase secrète', 'off'), m = h('p', { class: 'rouge', role: 'alert' }), go = h('button', { class: 'fort', type: 'submit' }, 'Ouvrir le coffre');
      return h('form', { class: 'forme', onsubmit: async e => { e.preventDefault(); go.disabled = true; go.textContent = 'Ouverture…'; await pause(50); const p = nacl.box.keyPair.fromSecretKey(await derive(x.value, E.encode('coffre-aline-timothee-v1')));
        if (S.coffre.length && !ouvreBloc(S.coffre[0].bloc, p.secretKey)) { go.disabled = false; go.textContent = 'Ouvrir le coffre'; m.textContent = "Ce n'est pas la bonne phrase."; return; } coffreCle = p.secretKey; clearTimeout(coffreFin); coffreFin = setTimeout(() => { coffreCle = null; if (page === 'coffre') dessine(); }, 3e5); x.blur(); dessine(); } },
        h('p', {}, 'Entre la phrase secrète de ton coffre, celle que tu as choisie avec Aline.'), h('label', {}, 'Phrase secrète', x), m, go); }
    const s = h('input', { required: true, maxlength: '80' }), i = h('input', { maxlength: '200', autocomplete: 'off' }), p = champMdp('Mot de passe', 'new-password'), gen = h('button', { type: 'button', onclick: () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789-_!*'; let o = ''; while (o.length < 20) { const v = nacl.randomBytes(1)[0]; if (v < A.length * 4) o += A[v % A.length]; } p.value = o; p.type = 'text'; } }, 'En créer un');
    return h('div', {}, h('ul', { class: 'liste' }, S.coffre.map(c => { const z = h('div', {}); return h('li', {}, h('div', { class: 'ligne' }, h('div', { class: 'pousse' }, h('p', { class: 'titre' }, c.service.replace(/^./, x => x.toUpperCase())), h('p', { class: 'doux petit' }, c.id || 'sans identifiant')), h('button', { onclick: () => { const v = ouvreBloc(c.bloc, coffreCle); if (v) copie(v.mdp); } }, 'Copier'), h('button', { class: 'nu', onclick: () => { if (z.firstChild) return z.replaceChildren(); const v = ouvreBloc(c.bloc, coffreCle); z.replaceChildren(h('p', { class: 'corps' }, h('code', {}, v ? v.mdp : 'illisible'))); setTimeout(() => z.replaceChildren(), 20000); } }, 'Voir')), z); }), attente.filter(o => o.a === 'coffre_ajout').map(o => h('li', { class: 'attend' }, h('p', { class: 'titre' }, o.dit), h('p', { class: 'doux petit' }, "En cours d'ajout")))), h('br'),
      h('form', { class: 'forme', onsubmit: async e => { e.preventDefault(); const c = nacl.box.keyPair(), n = nacl.randomBytes(24), z = nacl.box(E.encode(JSON.stringify({ service: s.value, id: i.value, mdp: p.value })), n, d(ALINE), c.secretKey); document.activeElement.blur(); if (await ordre({ a: 'coffre_ajout', bloc: 'COFFRE1.' + b(new Uint8Array([...c.publicKey, ...n, ...z])) }, { dit: s.value })) dis('Envoyé au coffre.'); } }, h('h2', {}, 'Ajouter ou remplacer'), h('label', {}, 'Service', s), h('label', {}, 'Identifiant', i), h('div', { class: 'rang deux' }, h('label', {}, 'Mot de passe', p), gen), h('button', { class: 'fort', type: 'submit' }, 'Ranger dans le coffre')),
      h('p', { class: 'doux petit' }, 'Le coffre se referme tout seul après 5 minutes.'));
  }
};
const minutes = x => +x.slice(0, 2) * 60 + +x.slice(3, 5);
const PX = 1.15, COURT = { 'MATH EXP': 'Maths exp.', 'ENS. SC': 'Ens. sci.', 'ACCOMPAGNEMT. PERSO.': 'AP', 'HISTOIRE-GEOGRAPHIE': 'Hist-géo', 'ENS CULT RELIG': 'Culture relig.' };
function blocs(date) {
  const reels = (S.cours || []).filter(x => x.date === date && !x.conge), ev = evenements().filter(e => e.date === date);
  const l = [...reels.map(x => ({ d: minutes(x.debut), f: minutes(x.fin), t: matiere(x.matiere), mini: COURT[x.matiere] || matiere(x.matiere), salle: x.salle, h: `${x.debut} - ${x.fin}`, s: [x.salle === 'ext' ? 'extérieur' : x.salle === 'SPORT' ? '' : x.salle && 'salle ' + x.salle, x.prof].filter(Boolean).join(', '), c: MATIERES[x.matiere]?.[1] || '#8b95a1', etat: x.annule ? 'Annulé' : x.modifie ? 'Modifié' : '', annule: x.annule })),
    ...ev.filter(e => e.heure).map(e => { const a = minutes(e.heure), z = e.fin ? minutes(e.fin) : a + 30; return { d: a, f: Math.max(z, a + 30), t: e.nom, h: e.fin && e.fin !== e.heure ? `${e.heure} - ${e.fin}` : e.heure, s: e.source, c: couleur(e.source), perso: true }; })].sort((x, y) => x.d - y.d || y.f - x.f);
  // Ce qui se chevauche se partage la largeur
  for (let i = 0; i < l.length;) { let fin = l[i].f, j = i; const cols = []; while (j < l.length && (j === i || l[j].d < fin)) { const k = cols.findIndex(z => z <= l[j].d); l[j].col = k < 0 ? cols.push(0) - 1 : k; cols[l[j].col] = l[j].f; fin = Math.max(fin, l[j].f); j++; } for (; i < j; i++) l[i].n = cols.length; }
  return l;
}
const bornes = l => ({ h0: Math.floor(Math.min(480, ...l.map(x => x.d)) / 60), h1: Math.ceil(Math.max(1080, ...l.map(x => x.f)) / 60) });
function grilleHeures(h0, h1) {
  const t = h('div', { class: 'journee' }); t.style.height = (h1 - h0) * 60 * PX + 'px';
  for (let i = h0; i < h1; i++) { const x = h('span', { class: 'heure' }, `${i}h`); x.style.top = (i - h0) * 60 * PX + 'px'; t.append(x); }
  return t;
}
function pose(zone, l, h0, h1, date, mini) {
  for (const x of l) { const b = h('div', { class: 'cours' + (x.annule ? ' annule' : '') + (x.f - x.d < 40 ? ' court' : ''), c: x.c, title: mini ? `${x.t}, ${x.h}${x.s ? ', ' + x.s : ''}` : null }, mini ? [h('p', { class: 'titre' }, x.mini || x.t), h('p', { class: 'petit' }, x.etat || (x.perso ? x.h : x.salle || ''))] : [h('p', { class: 'titre' }, x.t, x.etat ? h('span', { class: 'marque' }, x.etat) : null), h('p', { class: 'petit' }, x.h + (x.s ? ', ' + x.s : ''))]);
    b.style.top = (x.d - h0 * 60) * PX + 'px'; b.style.height = (x.f - x.d) * PX - 3 + 'px'; b.style.left = x.col / x.n * 100 + '%'; b.style.width = `calc(${100 / x.n}% - 3px)`; zone.append(b); }
  const m = new Date().getHours() * 60 + new Date().getMinutes(); if (date === iso(new Date()) && m > h0 * 60 && m < h1 * 60) { const x = h('div', { class: 'maintenant' }); x.style.top = (m - h0 * 60) * PX + 'px'; zone.append(x); }
}
function ecranSemaine() {
  const auj = iso(new Date()), lundi = jourDe(jourVu); lundi.setDate(lundi.getDate() - (lundi.getDay() + 6) % 7);
  const bouge = n => { const x = new Date(lundi); x.setDate(x.getDate() + 7 * n); jourVu = iso(x); dessine(); }, ouvre = j => { jourVu = j; vueAgenda = 'jour'; dessine(); scrollTo(0, 0); }, tous = evenements(), dc = S.cours || [];
  const sem = Array.from({ length: 7 }, (_, i) => iso(new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + i))), prises = sem.map(j => ({ j, l: blocs(j), e: tous.filter(e => e.date === j && !e.heure), conge: dc.some(x => x.date === j && x.conge) }));
  const cols = prises.filter((x, i) => i < 5 || x.l.length || x.e.length), { h0, h1 } = bornes(cols.flatMap(x => x.l)), dv = vue.devoirs().filter(x => sem.includes(x.date)), reste = tous.filter(e => sem.includes(e.date) && !e.heure && e.source !== 'Devoirs'), aCours = dc.some(x => sem.includes(x.date) && !x.conge), suivant = dc.find(x => !x.conge && x.date > sem[6]);
  const court = (j, o) => jourDe(j).toLocaleDateString('fr-FR', o), N = cols.length, large = e => { e.style.gridTemplateColumns = `repeat(${N}, minmax(0, 1fr))`; return e; };
  const tete = large(h('div', { class: 'semtete' }, cols.map(x => h('button', { class: x.j === auj ? 'auj' : null, 'aria-label': `Ouvrir ${dit(x.j)}`, onclick: () => ouvre(x.j) }, h('span', {}, court(x.j, { weekday: 'short' }).replace('.', '')), h('i', {}, String(jourDe(x.j).getDate())), h('div', { class: 'puces' }, x.e.slice(0, 4).map(e => h('span', { class: 'point', c: couleur(e.source), title: e.nom })))))));
  const t = grilleHeures(h0, h1), z = large(h('div', { class: 'zone semaine' }, cols.map(x => { const c = h('div', { class: 'col' + (x.conge ? ' conge' : '') }); pose(c, x.l, h0, h1, x.j, true); return c; }))); t.append(z);
  return h('div', {}, h('div', { class: 'ligne jours' }, h('button', { 'aria-label': 'Semaine précédente', onclick: () => bouge(-1) }, '‹'), h('h2', { class: 'pousse' }, `${court(sem[0], { day: 'numeric', month: sem[0].slice(0, 7) === sem[6].slice(0, 7) ? undefined : 'short' })} au ${court(sem[6], { day: 'numeric', month: 'long' })}`), sem.includes(auj) ? null : h('button', { onclick: () => { jourVu = auj; dessine(); } }, "Aujourd'hui"), h('button', { 'aria-label': 'Semaine suivante', onclick: () => bouge(1) }, '›')),
    !aCours ? h('div', { class: 'bloc sans' }, h('p', { class: 'titre' }, prises.some(x => x.conge) ? 'Vacances, pas de cours' : "L'emploi du temps de cette semaine n'est pas encore chargé"), suivant ? h('button', { onclick: () => { jourVu = suivant.date; dessine(); } }, 'Voir la semaine de reprise') : null) : null,
    tete, cols.some(x => x.l.length) ? t : null,
    reste.length ? h('section', { class: 'bloc sans' }, h('h2', {}, 'À ne pas oublier'), h('ul', { class: 'liste' }, reste.map(e => h('li', { class: 'ligne' }, point(e.source), h('div', { class: 'pousse' }, h('p', { class: 'titre' }, e.nom), h('p', { class: 'doux petit' }, `${dit(e.date)}, ${e.source}`)))))) : null,
    h('section', { class: 'bloc sans' }, h('h2', {}, 'Devoirs de la semaine'), dv.length ? [...new Set(dv.map(x => x.date))].map(j => h('div', { class: 'devjour' }, h('p', { class: 'etat' }, 'Pour ' + dit(j)), h('ul', { class: 'devoirs' }, triFaits(dv.filter(x => x.date === j)).map(ligneDevoir)))) : rien('Aucun devoir à rendre.')),
    S.cours_lus ? h('p', { class: 'doux petit' }, `Touche un jour pour voir le détail. Emploi du temps lu ${quand(S.cours_lus)}.`) : null);
}
function ecranJour() {
  const bouge = n => { const x = jourDe(jourVu); x.setDate(x.getDate() + n); jourVu = iso(x); dessine(); }, auj = iso(new Date()), dc = S.cours || [], c = dc.filter(x => x.date === jourVu), ev = evenements().filter(e => e.date === jourVu);
  const conge = c.some(x => x.conge), reels = c.filter(x => !x.conge), entier = ev.filter(e => !e.heure && e.source !== 'Devoirs'), dv = vue.devoirs(), dj = dv.filter(x => x.date === jourVu), dvs = dv.find(x => !x.fait && x.date > jourVu), suivant = dc.find(x => !x.conge && x.date > jourVu);
  const l = blocs(jourVu), { h0, h1 } = bornes(l), t = grilleHeures(h0, h1), zone = h('div', { class: 'zone' }); pose(zone, l, h0, h1, jourVu); t.append(zone);
  const connu = dc.length && jourVu <= dc.at(-1).date && jourVu >= dc[0].date, we = [0, 6].includes(jourDe(jourVu).getDay());
  return h('div', {}, h('div', { class: 'ligne jours' }, h('button', { 'aria-label': 'Jour précédent', onclick: () => bouge(-1) }, '‹'), h('h2', { class: 'pousse' }, jourDe(jourVu).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, x => x.toUpperCase())), jourVu !== auj ? h('button', { onclick: () => { jourVu = auj; dessine(); } }, "Aujourd'hui") : null, h('button', { 'aria-label': 'Jour suivant', onclick: () => bouge(1) }, '›')),
    entier.length ? h('ul', { class: 'liste entier' }, entier.map(e => h('li', { class: 'ligne' }, point(e.source), h('div', { class: 'pousse' }, h('p', { class: 'titre' }, e.nom), h('p', { class: 'doux petit' }, e.source))))) : null,
    !reels.length ? h('div', { class: 'bloc sans' }, h('p', { class: 'titre' }, conge ? 'Vacances, pas de cours' : connu || we ? 'Pas de cours' : "L'emploi du temps de ce jour n'est pas encore chargé"), suivant ? h('button', { onclick: () => { jourVu = suivant.date; dessine(); } }, `Prochains cours : ${dit(suivant.date)}`) : null) : null,
    l.length ? t : null,
    h('section', { class: 'bloc sans' }, h('h2', {}, 'Devoirs pour ce jour'), dj.length ? h('ul', { class: 'devoirs' }, triFaits(dj).map(ligneDevoir)) : [rien('Aucun devoir à rendre.'), dvs ? h('button', { onclick: () => { jourVu = dvs.date; dessine(); } }, `Prochains devoirs : ${dit(dvs.date)}`) : null]),
    routinesDu(jourVu).map(r => h('section', { class: 'bloc sans' }, h('h2', {}, r.nom + (r.heure ? `, ${r.heure}` : '')), jourVu <= auj ? etapes(r, jourVu) : h('ol', { class: 'doux' }, r.etapes.map(x => h('li', {}, x.t))))),
    S.cours_lus ? h('p', { class: 'doux petit' }, `Emploi du temps École Directe lu ${quand(S.cours_lus)}.`) : null);
}
const JOURS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'], jourSem = date => (jourDe(date).getDay() + 6) % 7;
const routinesDu = date => vue.routines().filter(r => r.etat === 'prete' && r.type === 'moi' && r.actif && r.jours.includes(jourSem(date))).sort((a, b) => (a.heure || '99').localeCompare(b.heure || '99'));
const quandRoutine = r => (r.jours.length === 7 ? 'tous les jours' : r.jours.join() === '0,1,2,3,4' ? 'en semaine' : r.jours.join() === '5,6' ? 'le week-end' : r.jours.map(j => JOURS[j]).join(', ')) + (r.heure ? ` à ${r.heure}` : '');
function etapes(r, date) {
  const c = vue.coches(r.id, date);
  return h('ul', { class: 'etapes' }, r.etapes.map((x, i) => h('li', {}, h('button', { role: 'checkbox', 'aria-checked': String(c.has(i)), onclick: () => ordre({ a: 'routine_coche', id: r.id, date, i, v: !c.has(i) }, { dit: r.nom }) }, h('span', { class: 'coche', 'aria-hidden': 'true' }), h('span', { class: 'pousse' }, x.t), x.min ? h('span', { class: 'doux petit' }, `${x.min} min`) : null))));
}
function carteRoutine(r, auj) {
  if (r.etat === 'generation') return h('section', { class: 'forme' }, h('h2', {}, r.nom || 'Nouvelle routine'), h('p', { class: 'etat petit' }, 'Aline la prépare. Compte 5 à 10 minutes.'), h('p', { class: 'doux' }, r.desc));
  const moi = r.type === 'moi', c = moi ? vue.coches(r.id, auj).size : 0, prevue = moi && r.actif && r.jours.includes(jourSem(auj)), modifie = () => { const t = prompt(`Que veux-tu changer dans « ${r.nom || 'cette routine'} » ?`, r.etat === 'probleme' ? r.desc : ''); if (t && t.trim()) ordre({ a: 'routine_modif', id: r.id, desc: t.trim() }, { dit: r.nom }); };
  return h('section', { class: 'forme routine' + (r.actif ? '' : ' eteinte') + (r.attend ? ' attend' : '') }, h('div', { class: 'ligne' }, h('div', { class: 'pousse' }, h('h2', {}, r.nom || 'Routine à revoir'), h('p', { class: 'doux petit' }, r.etat === 'probleme' ? "Aline n'a pas pu la créer : reformule avec Modifier" : quandRoutine(r) + (prevue ? `, ${c} sur ${r.etapes.length}` : ''))), r.etat === 'prete' ? h('button', { class: 'inter', role: 'switch', 'aria-checked': String(r.actif), 'aria-label': `Activer ${r.nom}`, onclick: () => ordre({ a: 'routine_actif', id: r.id, v: !r.actif }, { dit: r.nom }) }) : null),
    r.etat !== 'prete' ? h('p', {}, r.desc) : moi ? (prevue ? etapes(r, auj) : h('ol', { class: 'doux' }, r.etapes.map(x => h('li', {}, x.t + (x.min ? ` (${x.min} min)` : ''))))) : h('p', {}, r.consigne),
    r.lancee ? h('p', { class: 'petit etat' }, 'Lancement demandé') : r.derniere ? h('p', { class: 'petit doux' }, `Dernière fois : ${quand(r.derniere.t)}${r.derniere.etat === 'probleme' ? ", Aline n'a pas pu : elle t'explique dans la discussion" : ''}`) : null,
    h('div', { class: 'actions' }, !moi && r.etat === 'prete' && !r.lancee ? h('button', { onclick: () => ordre({ a: 'routine_lance', id: r.id }, { dit: r.nom }) }, 'Lancer maintenant') : null, h('button', { onclick: modifie }, 'Modifier'), r.etat === 'prete' ? h('button', { onclick: () => { const t = prompt('Dans quel dossier ? Laisse vide pour la sortir du dossier.', r.dossier || ''); if (t !== null) ordre({ a: 'routine_dossier', id: r.id, v: t.trim().slice(0, 40) }, { dit: r.nom }); } }, 'Ranger') : null, h('button', { class: 'nu', onclick: () => { if (confirm(`Supprimer « ${r.nom || 'cette routine'} » ?`)) ordre({ a: 'routine_suppr', id: r.id }, { dit: r.nom }); } }, 'Supprimer')));
}
const dossiersOuverts = new Set();
function dossier(nom, l, auj) {
  const duJour = r => r.actif && r.jours.includes(jourSem(auj)), tri = [...l].sort((a, b) => (duJour(b) - duJour(a)) || (a.jours[0] - b.jours[0]) || (a.heure || '99').localeCompare(b.heure || '99')), n = l.filter(duJour);
  const d = h('details', { class: 'dossier' }, h('summary', {}, h('span', { class: 'pousse' }, h('span', { class: 'titre' }, nom), h('span', { class: 'doux petit' }, `${l.length} routine${l.length > 1 ? 's' : ''}${n.length ? ", aujourd'hui : " + n.map(r => r.nom).join(', ') : ''}`))), tri.map(r => carteRoutine(r, auj)));
  d.open = dossiersOuverts.has(nom); d.addEventListener('toggle', () => d.open ? dossiersOuverts.add(nom) : dossiersOuverts.delete(nom)); return d;
}
ECRANS.routines = () => {
  const auj = iso(new Date()), l = vue.routines(), noms = [...new Set(l.filter(r => r.etat === 'prete' && r.dossier).map(r => r.dossier))].sort((a, b) => a.localeCompare(b)), t = h('textarea', { rows: '3', maxlength: '1500', required: true, placeholder: 'Le soir en semaine, 30 min de maths, 15 min de NSI, puis mon sac' }), titre = (x, y) => y.length ? [h('h2', { class: 'groupe' }, x), y.map(r => carteRoutine(r, auj))] : null, ordreR = (a, b) => (b.actif - a.actif) || (a.heure || '99').localeCompare(b.heure || '99');
  return h('div', {}, h('form', { class: 'forme', onsubmit: e => { e.preventDefault(); if (t.value.trim()) { t.blur(); ordre({ a: 'routine_genere', desc: t.value.trim() }, { dit: 'nouvelle routine' }); } } }, h('label', {}, 'Décris ta routine', t), h('p', { class: 'doux petit' }, 'Des étapes à cocher pour toi, ou un travail pour Aline, par exemple « Aline, chaque dimanche à 18h, résume ma semaine de cours ».'), h('button', { class: 'fort', type: 'submit' }, 'Générer la routine')),
    titre('En préparation', l.filter(r => r.etat !== 'prete')), noms.length ? [h('h2', { class: 'groupe' }, 'Dossiers'), noms.map(n => dossier(n, l.filter(r => r.etat === 'prete' && r.dossier === n), auj))] : null, titre('Les miennes', l.filter(r => r.etat === 'prete' && !r.dossier && r.type === 'moi').sort(ordreR)), titre('Celles d’Aline', l.filter(r => r.etat === 'prete' && !r.dossier && r.type === 'aline').sort(ordreR)), l.length ? null : rien('Aucune routine pour le moment.'));
};
// ---------- réponses ----------
// Mise en forme simple, construite élément par élément : aucun HTML reçu n'est jamais interprété.
function enLigne(t) {
  return t.split(/(`[^`\n]+`|\*\*[^\n]+?\*\*|(?<![\w*])\*(?=\S)[^*\n]*[^*\s]\*(?![\w*])|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>")\]]+)/).map((x, i) => {
    if (!(i % 2)) return x;
    if (x[0] === '`') return h('code', {}, x.slice(1, -1)); if (x.startsWith('**')) return h('strong', {}, enLigne(x.slice(2, -2))); if (x[0] === '*') return h('em', {}, x.slice(1, -1));
    const m = x.match(/^\[([^\]]+)\]\((.+)\)$/); return h('a', { href: m ? m[2] : x, target: '_blank', rel: 'noopener noreferrer' }, m ? m[1] : x);
  });
}
function miseEnForme(t) {
  const l = (t || '').replace(/\r/g, '').split('\n'), z = [], puce = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/, cases = x => x.trim().replace(/^\||\|$/g, '').split('|').map(y => y.trim());
  for (let i = 0; i < l.length;) {
    const x = l[i]; let m;
    if (!x.trim() || /^\s*-{3,}\s*$/.test(x)) { i++; continue; }
    if (x.trim().startsWith('```')) { const c = []; i++; while (i < l.length && !l[i].trim().startsWith('```')) c.push(l[i++]); i++; z.push(h('pre', {}, h('code', {}, c.join('\n')))); continue; }
    if (m = x.match(/^#{1,6}\s+(.*)$/)) { z.push(h('h3', {}, enLigne(m[1]))); i++; continue; }
    if (x.includes('|') && /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(l[i + 1] || '') && l[i + 1].includes('|')) { const r = []; for (i += 2; i < l.length && l[i].includes('|'); i++) r.push(cases(l[i])); z.push(h('div', { class: 'tableau' }, h('table', {}, h('thead', {}, h('tr', {}, cases(x).map(y => h('th', {}, enLigne(y))))), h('tbody', {}, r.map(y => h('tr', {}, y.map(c => h('td', {}, enLigne(c))))))))); continue; }
    if (m = x.match(puce)) { const num = !!m[1], debut = +m[1] || 1, li = []; while (i < l.length && (m = l[i].match(puce)) && !!m[1] === num) { li.push(h('li', { class: /^\s{2,}/.test(l[i]) ? 'sous' : null }, enLigne(m[2]))); i++; } z.push(h(num ? 'ol' : 'ul', num ? { start: String(debut) } : {}, li)); continue; }
    if (/^>\s?/.test(x)) { const c = []; while (i < l.length && /^>\s?/.test(l[i])) c.push(l[i++].replace(/^>\s?/, '')); z.push(h('blockquote', {}, enLigne(c.join('\n')))); continue; }
    const c = [x]; i++; while (i < l.length && l[i].trim() && !/^(#{1,6}\s|>|\s*```|\s*\|)/.test(l[i]) && !puce.test(l[i])) c.push(l[i++]); z.push(h('p', {}, enLigne(c.join('\n'))));
  }
  return z;
}
const ARCHIVE = 14 * 86400; let filtreReponse = 'recentes';
const reponseDe = (...ids) => (S.reponses || []).find(r => ids.includes(r.devoir || r.mail || r.tache)), ancienne = r => Date.now() / 1000 - r.t > ARCHIVE;
const titreReponse = r => r.matiere ? `${matiere(r.matiere)}, pour ${jourDe(r.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}` : r.titre;
const boutonReponse = (...ids) => { const r = reponseDe(...ids); return r ? h('button', { onclick: () => voirReponse(r) }, 'Voir la réponse') : null; };
let cible = null; // lien direct reçu dans la discussion : /reponses/#identifiant
function lisCible() { const m = location.hash.match(/^#(site-[\w-]{1,40})$/); if (m && pageAdresse() === 'reponses') { cible = m[1]; if (S && secrete) { page = 'reponses'; dessine(); } } }
lisCible(); addEventListener('hashchange', lisCible);
function ouvreCible() {
  const r = cible && (S.reponses || []).find(r => r.id === cible); if (!r) return;
  cible = null; ouverts.add('rep-' + r.id); filtreReponse = ancienne(r) ? 'archives' : 'recentes'; history.replaceState({ p: 'reponses' }, '', adresse('reponses'));
  setTimeout(() => document.getElementById('rep-' + r.id)?.scrollIntoView({ block: 'start' }));
}
function voirReponse(r) { ouverts.add('rep-' + r.id); filtreReponse = ancienne(r) ? 'archives' : 'recentes'; va('reponses'); document.getElementById('rep-' + r.id)?.scrollIntoView({ block: 'start' }); }
ECRANS.reponses = () => {
  ouvreCible();
  const F = { recentes: ['Récentes', r => !ancienne(r)], archives: ['Archives', ancienne] }, tout = S.reponses || [], l = tout.filter(F[filtreReponse][1]), jour = t => new Date(t * 1000).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: iso(new Date(t * 1000)).slice(0, 4) === iso(new Date()).slice(0, 4) ? undefined : 'numeric' });
  return h('div', {}, h('div', { class: 'onglets' }, Object.entries(F).map(([k, [n, f]]) => h('button', { 'aria-pressed': String(filtreReponse === k), onclick: () => { filtreReponse = k; dessine(); } }, `${n} (${tout.filter(f).length})`))),
    l.map(r => { const k = 'rep-' + r.id, e = h('details', { class: 'dossier reponse', id: k, c: MATIERES[r.matiere]?.[1] || '#8b95a1' }, h('summary', {}, h('span', { class: 'pousse' }, h('span', { class: 'titre' }, titreReponse(r)), h('span', { class: 'doux petit' }, jour(r.t)))),
      h('div', { class: 'contenu' }, r.demande ? h('p', { class: 'question' }, h('span', { class: 'doux petit' }, 'Ta demande'), r.demande) : null, h('div', { class: 'texte' }, miseEnForme(r.texte)), h('div', { class: 'actions' }, h('button', { onclick: () => copie(r.texte) }, 'Copier la réponse'))));
      e.open = ouverts.has(k); e.addEventListener('toggle', () => e.open ? ouverts.add(k) : ouverts.delete(k)); return e; }),
    l.length ? null : rien(filtreReponse === 'archives' ? 'Aucune réponse archivée.' : "Aucune réponse récente. Utilise « Demander à Aline » sur un devoir : elle s'affichera ici."),
    h('p', { class: 'doux petit' }, 'Une réponse passe dans les archives au bout de 2 semaines.'));
};
function ouvreBloc(t, k) { try { const r = d(t); return JSON.parse(D.decode(nacl.box.open(r.slice(56), r.slice(32, 56), r.slice(0, 32), k))); } catch { return null; } }
function demande(x) {
  const devoir = 'matiere' in x, nom = devoir ? `${matiere(x.matiere)}, pour ${dit(x.date)}` : x.nom || x.objet, defaut = devoir ? 'Explique-moi comment le faire' : 'fais le';
  const t = prompt(devoir ? `Que veux-tu demander à Aline pour « ${nom} » ? Par exemple : explique-moi, fais un plan, interroge-moi.` : `Que doit faire Aline pour « ${nom} » ? Tu peux préciser, ou laisser « fais le ».`, defaut);
  if (t !== null) ordre({ a: devoir ? 'devoir_aline' : x.nom ? 'tache_aline' : 'mail_aline', id: x.id, texte: t.trim() || defaut }, { dit: nom }).then(ok => { if (ok && devoir) dis('Demandé. La réponse arrive sur Telegram et dans Réponses, en 5 à 10 minutes.'); });
}

// ---------- post-it ----------
let debut = 0;
function eventail(ouvrir) {
  const deja = ouvrir ?? !!$('.postit.ouvert'); document.querySelectorAll('.voile,.postit').forEach(e => e.remove());
  const n = vue.notes(), PAR = 5; if (debut >= n.length) debut = 0;
  const l = n.slice(debut, debut + PAR), cartes = [h('button', { class: 'carte neuve', onclick: () => edite() }, 'Nouvelle note'), ...l.map(x => h('button', { class: 'carte c' + x.c, onclick: () => edite(x) }, x.texte.slice(0, 140) || '(vide)'))];
  if (n.length > PAR) cartes.push(h('button', { class: 'carte neuve', onclick: () => { debut += PAR; eventail(true); } }, debut + PAR < n.length ? `Voir la suite (${n.length - debut - PAR})` : 'Revenir au début'));
  const v = h('div', { class: 'voile', onclick: () => ferme() }), z = h('div', { class: 'postit' }, cartes, h('button', { class: 'bouton-notes', 'aria-label': 'Mes notes', 'aria-expanded': 'false', onclick: () => z.classList.contains('ouvert') ? ferme() : ouvre() }, icone('notes')));
  const ouvre = () => { const R = Math.min(innerWidth - 175, 330), t = cartes.length; z.classList.add('ouvert'); v.classList.add('vu'); z.lastChild.setAttribute('aria-expanded', 'true'); cartes.forEach((c, i) => { const a = t === 1 ? 45 : 4 + 86 * i / (t - 1), r = a * Math.PI / 180; c.tabIndex = 0; c.style.zIndex = i; c.style.transform = `translate(${-R * Math.cos(r)}px,${-R * Math.sin(r) - (1 - Math.sin(r)) * 10}px) rotate(${(a - 90) / 4}deg)`; c.style.transitionDelay = i * 25 + 'ms'; }); };
  const ferme = () => { z.classList.remove('ouvert'); v.classList.remove('vu'); z.lastChild.setAttribute('aria-expanded', 'false'); cartes.forEach(c => { c.tabIndex = -1; c.style.transform = ''; }); };
  cartes.forEach(c => c.tabIndex = -1); document.body.append(v, z); if (deja) requestAnimationFrame(ouvre);
}
function edite(x) {
  let c = x ? x.c : 0; const id = x ? x.id : b(nacl.randomBytes(9)), t = h('textarea', { maxlength: '4000', 'aria-label': 'Texte de la note', placeholder: 'Écris ta note' }); t.value = x ? x.texte : '';
  const fin = () => { f.remove(); eventail(true); }, sauve = () => { const v = t.value.trim(); f.remove(); if (v && (!x || v !== x.texte || c !== x.c)) ordre({ a: 'note', id, texte: v, c, t: Date.now() }, { dit: 'note' }).then(ok => { if (!ok) edite({ id, texte: v, c }); }); eventail(true); };
  const teintes = h('div', { class: 'couleurs' }, ['#f7d774', '#f5a9a0', '#a5dcb6', '#a6cff0', '#d9d3c5'].map((k, i) => h('button', { c: k, 'aria-label': ['Jaune', 'Rose', 'Vert', 'Bleu', 'Gris'][i], 'aria-pressed': String(i === c), onclick: e => { c = i; f.className = 'editeur c' + c; [...teintes.children].forEach((y, j) => y.setAttribute('aria-pressed', String(j === i))); } })));
  const f = h('div', { class: 'editeur c' + c, role: 'dialog', 'aria-label': 'Note', onkeydown: e => e.key === 'Escape' && sauve() }, t, teintes, h('div', { class: 'ligne' }, h('button', { onclick: sauve }, 'Enregistrer'), h('button', { onclick: fin }, 'Annuler'), x ? h('button', { onclick: () => { if (confirm('Supprimer cette note ?')) { f.remove(); ordre({ a: 'note', id, suppr: true }, { dit: 'note' }); eventail(true); } } }, 'Supprimer') : null));
  document.body.append(f); t.focus();
}

for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => actif = Date.now(), { passive: true });
setInterval(() => { if (secrete && Date.now() - actif > 18e5) verrouille(); else if (secrete && S && !document.hidden) charge(); }, 12e4);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { quitte = Date.now(); return; }
  if (demandeEnCours) return;
  if (!secrete) { if (lire(F) && quitte && Date.now() - quitte > 3e4) entree(); return; }
  if (Date.now() - actif > 18e5 || (lire(F) && quitte && Date.now() - quitte > 6e4 && !$('.editeur'))) verrouille(); else if (S) charge(); });
entree();
