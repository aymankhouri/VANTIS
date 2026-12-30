
/* ===== VANTIS core: storage, crypto, science ===== */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const round = (v, d=0) => { const k = Math.pow(10,d); return Math.round(v*k)/k; };
const fmt = (v, d=0) => v==null || isNaN(v) ? '–' : Number(v).toLocaleString('en-GB', {minimumFractionDigits:d, maximumFractionDigits:d});
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
function dayKey(d=new Date()){ const x = new Date(d); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); }
function parseDay(k){ const [y,m,d] = k.split('-').map(Number); return new Date(y, m-1, d, 12); }
function addDays(k, n){ const d = parseDay(k); d.setDate(d.getDate()+n); return dayKey(d); }
function daysBetween(a, b){ return Math.round((parseDay(b) - parseDay(a)) / 86400000); }
function fmtDate(k, opts){ return parseDay(k).toLocaleDateString('en-GB', opts || {day:'numeric', month:'short'}); }
function fmtTime(ts){ return new Date(ts).toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'}); }
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

/* ---------- IndexedDB ---------- */
const DB_NAME = 'vantis', STORE = 'kv';
let _db = null;
function idb(){ if (_db) return Promise.resolve(_db); return new Promise((res, rej) => { const r = indexedDB.open(DB_NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => { _db = r.result; res(_db); }; r.onerror = () => rej(r.error); }); }
async function kvGet(k){ const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readonly').objectStore(STORE).get(k); t.onsuccess = () => res(t.result); t.onerror = () => rej(t.error); }); }
async function kvSet(k, v){ const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite').objectStore(STORE).put(v, k); t.onsuccess = () => res(); t.onerror = () => rej(t.error); }); }
async function kvDel(k){ const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite').objectStore(STORE).delete(k); t.onsuccess = () => res(); t.onerror = () => rej(t.error); }); }
async function kvClear(){ const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite').objectStore(STORE).clear(); t.onsuccess = () => res(); t.onerror = () => rej(t.error); }); }

/* ---------- Crypto: PBKDF2 -> AES-GCM ---------- */
const te = new TextEncoder(), td = new TextDecoder();
const b64 = buf => { const b = new Uint8Array(buf); let s = ''; for (let i=0;i<b.length;i+=0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i+0x8000)); return btoa(s); };
const unb64 = s => { const bin = atob(s); const b = new Uint8Array(bin.length); for (let i=0;i<bin.length;i++) b[i] = bin.charCodeAt(i); return b; };
async function deriveKey(secret, salt, iter){ const base = await crypto.subtle.importKey('raw', te.encode(secret), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations: iter, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']); }
async function encryptJSON(obj, key){ const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, te.encode(JSON.stringify(obj))); return {iv: b64(iv), ct: b64(ct)}; }
async function decryptJSON(blob, key){ const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv: unb64(blob.iv)}, key, unb64(blob.ct)); return JSON.parse(td.decode(pt)); }
const PBKDF2_ITER = 250000;

/* Vault layout in IndexedDB:
   'meta'  : {v, locked:boolean, salt?, iter?, check?{iv,ct}, settings:{autoLockMin}}
   'state' : plain state object (no passcode) OR {iv, ct} (passcode set)
   'photos': {id: blob or {iv,ct,type}}  */
const Vault = {
  meta: null, key: null, state: null,
  async loadMeta(){ this.meta = (await kvGet('meta')) || null; return this.meta; },
  async exists(){ return !!(await kvGet('meta')); },
  async openPlain(){ this.key = null; this.state = (await kvGet('state')) || null; return this.state; },
  async unlock(pin){ const m = this.meta; const key = await deriveKey(pin, unb64(m.salt), m.iter || PBKDF2_ITER); try { const c = await decryptJSON(m.check, key); if (c !== 'vantis-ok') throw 0; } catch(e){ return false; } this.key = key; const blob = await kvGet('state'); this.state = blob ? await decryptJSON(blob, key) : null; return true; },
  async save(){ if (!this.state) return; if (this.key) await kvSet('state', await encryptJSON(this.state, this.key)); else await kvSet('state', JSON.parse(JSON.stringify(this.state))); },
  async setPasscode(pin){ const salt = crypto.getRandomValues(new Uint8Array(16)); const key = await deriveKey(pin, salt, PBKDF2_ITER); const check = await encryptJSON('vantis-ok', key); const old = this.key; this.key = key; this.meta = Object.assign({}, this.meta || {v:1}, {locked:true, salt: b64(salt), iter: PBKDF2_ITER, check}); await kvSet('meta', this.meta); await this.save(); await this.reencryptPhotos(old, key); },
  async removePasscode(){ const old = this.key; this.key = null; this.meta = Object.assign({}, this.meta, {locked:false}); delete this.meta.salt; delete this.meta.check; await kvSet('meta', this.meta); await this.save(); await this.reencryptPhotos(old, null); },
  async initMeta(){ if (!this.meta) { this.meta = {v:1, locked:false, settings:{autoLockMin: 5}}; await kvSet('meta', this.meta); } },
  async putPhoto(id, blob){ if (this.key) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({name:'AES-GCM', iv}, this.key, await blob.arrayBuffer()); await kvSet('photo:'+id, {enc:true, iv: b64(iv), ct: b64(ct), type: blob.type}); } else await kvSet('photo:'+id, blob); },
  async getPhoto(id){ const v = await kvGet('photo:'+id); if (!v) return null; if (v.enc) { if (!this.key) return null; const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv: unb64(v.iv)}, this.key, unb64(v.ct)); return new Blob([pt], {type: v.type}); } return v; },
  async delPhoto(id){ await kvDel('photo:'+id); },
  async reencryptPhotos(oldKey, newKey){ const db = await idb(); const keys = await new Promise((res, rej) => { const r = db.transaction(STORE).objectStore(STORE).getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); for (const k of keys) { if (typeof k !== 'string' || !k.startsWith('photo:')) continue; let v = await kvGet(k); let blob; if (v && v.enc) { if (!oldKey) continue; const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv: unb64(v.iv)}, oldKey, unb64(v.ct)); blob = new Blob([pt], {type: v.type}); } else blob = v; if (newKey) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({name:'AES-GCM', iv}, newKey, await blob.arrayBuffer()); await kvSet(k, {enc:true, iv: b64(iv), ct: b64(ct), type: blob.type}); } else await kvSet(k, blob); } },
  async exportAll(includePhotos=true){ const photos = {}; if (includePhotos) { const db = await idb(); const keys = await new Promise(res => { const r = db.transaction(STORE).objectStore(STORE).getAllKeys(); r.onsuccess = () => res(r.result); }); for (const k of keys) { if (typeof k === 'string' && k.startsWith('photo:')) { const b = await this.getPhoto(k.slice(6)); if (b) photos[k.slice(6)] = {type: b.type, data: b64(await b.arrayBuffer())}; } } } return {app:'VANTIS', version:1, exportedAt: new Date().toISOString(), state: this.state, photos}; },
  async importAll(data){ if (!data || data.app !== 'VANTIS' || !data.state) throw new Error('This file is not a VANTIS backup.'); this.state = data.state; migrate(this.state); await this.save(); if (data.photos) for (const id in data.photos) { const p = data.photos[id]; await this.putPhoto(id, new Blob([unb64(p.data)], {type: p.type})); } },
  async wipe(){ await kvClear(); this.meta = null; this.key = null; this.state = null; }
};

function emptyState(){ return { v:1, createdAt: Date.now(), profile: null, measurements: [], workouts: [], foods: [], water: {}, sleep: [], routines: [], customExercises: [], savedMeals: [], favourites: [], recentFoods: [], photos: [], checkins: {}, xpLog: [], achievements: {}, prefs: { bodyView:'front', bodyMode:'recovery' }, lastBackup: null }; }
function migrate(s){ const e = emptyState(); for (const k in e) if (s[k] === undefined) s[k] = e[k]; return s; }

/* ===== Science ===== */
const ACTIVITY = { sedentary:{label:'Mostly sitting', f:1.2}, light:{label:'Lightly active', f:1.375}, moderate:{label:'Moderately active', f:1.55}, very:{label:'Very active', f:1.725}, extra:{label:'Extremely active', f:1.9} };
const GOALS = { lose:{label:'Lose fat'}, recomp:{label:'Recomposition'}, maintain:{label:'Maintain'}, muscle:{label:'Build muscle'}, strength:{label:'Build strength'} };
function age(p){ return p.age; }
function bmi(w, h){ return w / Math.pow(h/100, 2); }
function bmr(p, w, bf){ const mifflin = 10*w + 6.25*p.height - 5*p.age + (p.sex === 'female' ? -161 : 5); if (bf != null && bf > 2) { const lbm = w * (1 - bf/100); return { value: 370 + 21.6*lbm, method: 'Katch-McArdle' }; } return { value: mifflin, method: 'Mifflin-St Jeor' }; }
function latestMeasurement(s, upTo){ const list = s.measurements.filter(m => !upTo || m.date <= upTo).sort((a,b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.ts - b.ts); return list[list.length-1] || null; }
function currentStats(s, upTo){
  const p = s.profile; const m = latestMeasurement(s, upTo) || {};
  const w = m.weight || p.weight; const bf = m.bf != null ? m.bf : (p.bf != null ? p.bf : null);
  const b = bmr(p, w, bf);
  const act = ACTIVITY[p.activity] || ACTIVITY.light;
  let tdee = b.value * act.f;
  // steps refinement: if steps logged, nudge by up to ±8%
  if (p.steps) { const exp = {sedentary:4000, light:6500, moderate:8500, very:11000, extra:14000}[p.activity] || 6500; tdee *= clamp(1 + (p.steps - exp)/exp * 0.08, 0.92, 1.08); }
  return { weight: w, bf, lean: bf != null ? w*(1-bf/100) : null, fatMass: bf != null ? w*bf/100 : null, bmi: bmi(w, p.height), bmr: b.value, bmrMethod: b.method, tdee, meas: m };
}
function baseTargets(s){
  const p = s.profile; const c = currentStats(s);
  const goal = p.goal || 'maintain';
  let kcal = c.tdee, rate = 0; // rate = target kg/week change
  if (goal === 'lose') { kcal = c.tdee * 0.80; rate = -0.006 * c.weight; }
  else if (goal === 'recomp') { kcal = c.tdee * 0.95; rate = -0.0015 * c.weight; }
  else if (goal === 'muscle') { kcal = c.tdee * 1.08; rate = p.experience === 'beginner' ? 0.0035*c.weight : 0.002*c.weight; }
  else if (goal === 'strength') { kcal = c.tdee * 1.05; rate = 0.0015*c.weight; }
  const floor = Math.max(c.bmr * 1.05, p.sex === 'female' ? 1200 : 1500);
  kcal = Math.max(kcal, floor);
  return { kcal, rate, goal, tdee: c.tdee };
}
/* Adaptive targets: compare 7-day weight trend with goal rate; adjust by at most ±250 kcal, only with enough data. */
function weightTrend(s, endDay){
  endDay = endDay || dayKey();
  const pts = s.measurements.filter(m => m.weight && m.date <= endDay && m.date >= addDays(endDay, -20)).map(m => ({x: daysBetween(addDays(endDay,-20), m.date), y: m.weight, date: m.date}));
  if (pts.length < 3) return null;
  const span = pts[pts.length-1].x - pts[0].x; if (span < 6) return null;
  const n = pts.length, mx = pts.reduce((a,p)=>a+p.x,0)/n, my = pts.reduce((a,p)=>a+p.y,0)/n;
  let num=0, den=0; pts.forEach(p => { num += (p.x-mx)*(p.y-my); den += (p.x-mx)*(p.x-mx); });
  if (!den) return null;
  return { perWeek: num/den*7, n, span };
}
function targets(s, day){
  const b = baseTargets(s); const p = s.profile; const c = currentStats(s, day);
  const tr = weightTrend(s, day);
  let adj = 0, note = '';
  if (tr) { const diff = tr.perWeek - b.rate; // positive = gaining faster / losing slower than goal
    adj = clamp(-diff * 7.7 * 1000 / 7 * 0.5, -250, 250); // half-correct the gap (7700 kcal ≈ 1 kg)
    adj = Math.round(adj/10)*10;
    note = 'Adjusted ' + (adj>0?'+':'') + adj + ' kcal from your ' + (tr.perWeek>0?'+':'') + round(tr.perWeek,2) + ' kg/week trend.';
  }
  let kcal = Math.max(b.kcal + adj, Math.max(c.bmr*1.05, p.sex==='female'?1200:1500));
  kcal = Math.round(kcal/10)*10;
  const proteinPerKg = (b.goal==='lose'||b.goal==='recomp') ? 2.2 : 1.8;
  const refW = c.bf != null ? Math.min(c.weight, c.lean/0.78) : Math.min(c.weight, 25*Math.pow(p.height/100,2));
  const protein = Math.round(proteinPerKg * refW);
  const fat = Math.round(Math.max(0.8*refW, kcal*0.22/9));
  const carbs = Math.max(0, Math.round((kcal - protein*4 - fat*9)/4));
  const fibre = Math.round(kcal/1000*14);
  const water = Math.round(c.weight*35/50)*50 + (p.activity==='very'||p.activity==='extra'?500:0);
  return { kcal, protein, carbs, fat, fibre, water, tdee: c.tdee, trend: tr, adj, note, goalRate: b.rate, adaptive: !!tr };
}

/* e1RM */
function epley(w, r){ return r <= 1 ? w : w * (1 + r/30); }
function brzycki(w, r){ return r <= 1 ? w : (r >= 37 ? w : w * 36/(37-r)); }
function e1rm(w, r){ if (!w || !r) return 0; if (r > 15) return epley(w, 15) * 0.98; return (epley(w, r) + brzycki(w, r)) / 2; }

/* Recovery model: each working set adds fatigue to primary (1.0) and secondary (0.45) muscles,
   scaled by effort (RIR). Fatigue decays exponentially; larger muscles recover slower. */
const RECOVERY_HOURS = { quads:60, hamstrings:60, glutes:60, lower_back:60, lats:54, chest:50, upper_back:50, traps:42, front_delts:42, side_delts:40, rear_delts:40, biceps:40, triceps:40, abs:36, obliques:36, calves:36, adductors:48, hip_flexors:36, forearms:30, serratus:36, tibialis:30, neck:36 };
function setEffort(set){ const rir = set.rir != null ? set.rir : (set.rpe != null ? 10 - set.rpe : 2); return clamp(0.55 + (4 - clamp(rir,0,5)) * 0.11, 0.5, 1.05) * (set.warmup ? 0.3 : 1); }
function allExercises(s){ return EXERCISES.concat((s && s.customExercises) || []); }
function findExercise(s, id){ return allExercises(s).find(e => e.id === id) || null; }
function findExerciseByName(s, name){ const n = normName(name); return allExercises(s).find(e => normName(e.name) === n) || null; }
function normName(s){ return String(s||'').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
/* returns {muscle: {fatigue 0..1, lastTs, pump 0..1}} at time ts */
function muscleState(s, ts){
  ts = ts || Date.now();
  const out = {}; MUSCLE_IDS.forEach(m => out[m] = {load: 0, lastTs: 0, pumpLoad: 0, sets7: 0});
  for (const w of s.workouts) {
    const end = w.endTs || w.ts; if (end > ts) continue;
    const hrs = (ts - end) / 3600000;
    if (hrs > 24*10 && ts - end > 7*86400000) continue;
    for (const ex of w.exercises) {
      const def = findExercise(s, ex.exId) || findExerciseByName(s, ex.name); if (!def) continue;
      const sets = ex.sets.filter(st => st.done !== false);
      if (!sets.length) continue;
      let eff = sets.reduce((a, st) => a + setEffort(st), 0);
      if (def.type === 'cardio') { const mins = sets.reduce((a, st) => a + (st.duration || 0), 0); eff = clamp(mins / 12, 0.3, 4); }
      const apply = (m, k) => { if (!out[m]) return; const tau = (RECOVERY_HOURS[m] || 48) / Math.LN2 / 1.6; out[m].load += eff * k * 0.16 * Math.exp(-hrs / tau) * 1.0; if (end > out[m].lastTs) out[m].lastTs = end; if (hrs < 6) out[m].pumpLoad += eff * k * Math.exp(-hrs / 2.2); if (ts - end <= 7*86400000) out[m].sets7 += sets.length * k * (def.type==='cardio'?0.5:1); };
      def.primary.forEach(m => apply(m, 1)); def.secondary.forEach(m => apply(m, 0.45));
    }
  }
  const res = {};
  for (const m of MUSCLE_IDS) { const o = out[m]; res[m] = { fatigue: clamp(1 - Math.exp(-o.load), 0, 1), lastTs: o.lastTs, pump: clamp(o.pumpLoad / 4, 0, 1), sets7: o.sets7 }; }
  return res;
}
function readiness(ms){ let tot = 0, n = 0; const big = ['chest','lats','upper_back','quads','hamstrings','glutes','front_delts','side_delts','biceps','triceps']; big.forEach(m => { tot += 1 - ms[m].fatigue; n++; }); return Math.round(tot / n * 100); }
function recoveryLabel(f){ return f < 0.15 ? 'Recovered' : f < 0.4 ? 'Recovering' : f < 0.7 ? 'Fatigued' : 'Heavily fatigued'; }

/* Weekly sets per muscle (primary 1, secondary 0.5) */
function weeklySets(s, endDay){
  endDay = endDay || dayKey(); const start = addDays(endDay, -6);
  const out = {}; MUSCLE_IDS.forEach(m => out[m] = 0);
  for (const w of s.workouts) { if (w.date < start || w.date > endDay) continue; for (const ex of w.exercises) { const def = findExercise(s, ex.exId) || findExerciseByName(s, ex.name); if (!def) continue; const n = ex.sets.filter(st => st.done !== false && !st.warmup).length; def.primary.forEach(m => out[m] += n); def.secondary.forEach(m => out[m] += n*0.5); } }
  return out;
}
function workoutVolume(w){ let v = 0; const S0 = (typeof S === 'function') ? S() : null; const bw = S0 && S0.profile ? currentStats(S0).weight : 0; for (const ex of w.exercises) for (const st of ex.sets) { if (st.done === false || st.warmup) continue; let load = st.weight || 0; if (ex.type === 'bw') load += bw * 0.95; v += load * (st.reps || 0); } return v; }
function workoutSets(w){ let n = 0; for (const ex of w.exercises) n += ex.sets.filter(st => st.done !== false && !st.warmup).length; return n; }
function workoutMinutes(w){ if (w.duration) return w.duration; if (w.endTs && w.ts) return Math.max(1, Math.round((w.endTs - w.ts)/60000)); return Math.max(10, workoutSets(w) * 3); }
function workoutKcal(s, w){ const bw = currentStats(s, w.date).weight; let kcal = 0; const mins = workoutMinutes(w); let cardioMin = 0;
  for (const ex of w.exercises) { const def = findExercise(s, ex.exId) || findExerciseByName(s, ex.name); if (def && def.type === 'cardio') { const m = ex.sets.reduce((a, st) => a + (st.duration || 0), 0); cardioMin += m; kcal += (def.met || 7) * 3.5 * bw / 200 * m; } }
  const strengthMin = Math.max(0, mins - cardioMin); const hard = w.exercises.some(ex => ex.sets.some(st => st.rir != null && st.rir <= 1));
  kcal += (hard ? 6 : 5) * 3.5 * bw / 200 * strengthMin * (cardioMin && !strengthMin ? 0 : 1);
  return Math.round(kcal);
}

/* Personal records */
function exerciseHistory(s, exId, name, beforeTs){ const h = []; for (const w of s.workouts) { if (beforeTs && (w.endTs||w.ts) >= beforeTs) continue; for (const ex of w.exercises) if (ex.exId === exId || normName(ex.name) === normName(name)) h.push({w, ex}); } return h.sort((a,b) => (a.w.ts) - (b.w.ts)); }
function bestOf(hist){ let best = {weight:0, e1rm:0, reps:0, volume:0}; for (const {ex} of hist) for (const st of ex.sets) { if (st.done === false || st.warmup) continue; best.weight = Math.max(best.weight, st.weight||0); best.e1rm = Math.max(best.e1rm, e1rm(st.weight, st.reps)); best.reps = Math.max(best.reps, st.reps||0); } return best; }
function detectPRs(s, w){
  const prs = [];
  for (const ex of w.exercises) {
    const hist = exerciseHistory(s, ex.exId, ex.name, w.ts).filter(h => h.w.id !== w.id);
    if (!hist.length) continue; // first time is a baseline, not a record
    const prev = bestOf(hist); const cur = bestOf([{ex}]);
    if (cur.e1rm > prev.e1rm * 1.001 && cur.e1rm > 0) prs.push({name: ex.name, type: 'Estimated 1RM', value: round(cur.e1rm,1) + ' kg', prev: round(prev.e1rm,1) + ' kg'});
    else if (cur.weight > prev.weight && cur.weight > 0) prs.push({name: ex.name, type: 'Heaviest weight', value: cur.weight + ' kg', prev: prev.weight + ' kg'});
  }
  return prs;
}
/* Double progression suggestion */
function suggestNext(s, ex, def){
  const sets = ex.sets.filter(st => st.done !== false && !st.warmup); if (!sets.length) return null;
  const top = Math.max(...sets.map(st => st.weight || 0));
  const reps = sets.map(st => st.reps || 0); const minReps = Math.min(...reps);
  const avgRir = sets.reduce((a, st) => a + (st.rir != null ? st.rir : 2), 0) / sets.length;
  const hi = ex.repMax || 12, lo = ex.repMin || (def && def.type === 'bw' ? 6 : 8);
  if (def && def.type === 'cardio') return null;
  if (def && def.type === 'bw' && !top) { return minReps >= hi ? {text: 'Add load or a harder variation', weight: 0, reps: lo} : {text: 'Aim for ' + (minReps + 1) + '+ reps per set', weight: 0, reps: minReps + 1}; }
  const inc = top < 20 ? 1 : top < 60 ? 2.5 : 5;
  if (reps.every(r => r >= hi) && avgRir >= 1) return {text: 'Increase to ' + round(top + inc, 2) + ' kg × ' + lo, weight: round(top+inc,2), reps: lo};
  if (minReps < lo && avgRir <= 0) return {text: 'Repeat ' + top + ' kg and build reps to ' + lo, weight: top, reps: lo};
  return {text: 'Keep ' + top + ' kg, aim for ' + Math.min(hi, minReps + 1) + '+ reps', weight: top, reps: Math.min(hi, minReps + 1)};
}

/* Nutrition helpers */
function sumFoods(list){ const t = {kcal:0, p:0, c:0, f:0, fib:0}; list.forEach(x => { t.kcal += x.kcal; t.p += x.p; t.c += x.c; t.f += x.f; t.fib += x.fib || 0; }); return t; }
function dayFoods(s, day){ return s.foods.filter(f => f.date === day); }
