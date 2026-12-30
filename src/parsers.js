
/* ===== Deterministic parsers: workout text and food text ===== */
const NUMWORDS = {a:1, an:1, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, half:0.5};
function lev(a, b){ if (a === b) return 0; const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let prev = Array.from({length:n+1}, (_, i) => i); for (let i=1;i<=m;i++){ const cur = [i]; for (let j=1;j<=n;j++){ cur[j] = Math.min(prev[j]+1, cur[j-1]+1, prev[j-1] + (a[i-1]===b[j-1]?0:1)); } prev = cur; } return prev[n]; }
function matchExercise(s, text){
  const q = normName(text); if (!q) return null;
  const list = allExercises(s);
  if (EX_ALIASES[q]) { const e = list.find(x => x.name === EX_ALIASES[q]); if (e) return {ex:e, score:1}; }
  let best = null, bs = 0;
  for (const e of list) {
    const n = normName(e.name);
    let sc = 0;
    if (n === q) sc = 1;
    else if (n.includes(q) && q.length >= 3) sc = 0.8 + 0.15 * q.length / n.length;
    else if (q.includes(n)) sc = 0.8 + 0.15 * n.length / q.length;
    else {
      const qt = q.split(' '), nt = n.split(' ');
      const hit = qt.filter(t => nt.some(u => u === t || (t.length > 3 && (u.startsWith(t) || t.startsWith(u))) || lev(t,u) <= (t.length > 5 ? 2 : 1))).length;
      sc = hit / Math.max(qt.length, nt.length) * 0.78;
      const d = lev(q, n); if (d <= 2 && q.length > 4) sc = Math.max(sc, 0.75);
    }
    for (const al of (e.aliases || [])) { const a = normName(al); if (a === q) sc = Math.max(sc, 0.98); }
    if (sc > bs) { bs = sc; best = e; }
  }
  return best && bs >= 0.45 ? {ex: best, score: bs} : null;
}

function splitWorkoutText(text){
  let t = ' ' + text.replace(/\n|;/g, ', ') + ' ';
  t = t.replace(/\s+(?:and|then|plus|&)\s+(?=(?:\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:x\s*)?[a-z])/gi, ', ');
  t = t.replace(/\s+(?:and then|then|followed by)\s+/gi, ', ');
  return t.split(',').map(x => x.trim()).filter(Boolean);
}
function parseWorkoutText(s, text){
  const parts = splitWorkoutText(text);
  const out = [];
  for (const raw of parts) {
    let t = ' ' + raw.toLowerCase().replace(/×/g, 'x').replace(/\bkgs?\b/g, 'kg').replace(/\blbs?\b/g, 'lb') + ' ';
    const item = {raw, name:'', exId:null, matched:false, sets:[], note:'', each:false, type:'weight'};
    let m;
    // cardio: duration / distance
    let duration = null, distance = null;
    if ((m = t.match(/(\d+(?:\.\d+)?)\s*(km|kilometres|kilometers|k)\b/))) { distance = +m[1]; t = t.replace(m[0], ' '); }
    else if ((m = t.match(/(\d+(?:\.\d+)?)\s*(miles?|mi)\b/))) { distance = +m[1] * 1.60934; t = t.replace(m[0], ' '); }
    else if ((m = t.match(/(\d+(?:\.\d+)?)\s*m\b(?!in)/))) { distance = +m[1]/1000; t = t.replace(m[0], ' '); }
    if ((m = t.match(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|h)\b/))) { duration = (duration||0) + +m[1]*60; t = t.replace(m[0], ' '); }
    if ((m = t.match(/(\d+(?:\.\d+)?)\s*(minutes|minute|mins|min)\b/))) { duration = (duration||0) + +m[1]; t = t.replace(m[0], ' '); }
    if ((m = t.match(/(\d+(?:\.\d+)?)\s*(seconds|second|secs|sec|s)\b/)) && duration == null) { duration = +m[1]/60; t = t.replace(m[0], ' '); }
    // RIR / RPE
    let rir = null;
    if ((m = t.match(/(?:rir|reps in reserve)\s*(\d)/)) || (m = t.match(/(\d)\s*rir\b/))) { rir = +m[1]; t = t.replace(m[0], ' '); }
    else if ((m = t.match(/rpe\s*(\d+(?:\.\d+)?)/))) { rir = clamp(Math.round(10 - +m[1]), 0, 10); t = t.replace(m[0], ' '); }
    else if (/\bto failure\b|\bfailure\b/.test(t)) { rir = 0; t = t.replace(/\b(to )?failure\b/, ' '); }
    // rest
    let rest = null;
    if ((m = t.match(/(?:rest(?:ing)?\s*)(\d+)\s*(s|sec|secs|seconds|m|min|mins)?/))) { rest = +m[1] * (/^m/.test(m[2]||'s') ? 60 : 1); t = t.replace(m[0], ' '); }
    // bodyweight markers
    const bw = /\b(bodyweight|body weight|bw)\b/.test(t); t = t.replace(/\b(bodyweight|body weight|bw)\b/g, ' ');
    if (/\b(each|per hand|per arm|per side|ea)\b/.test(t)) { item.each = true; t = t.replace(/\b(each|per hand|per arm|per side|ea)\b/g, ' '); }
    // sets x reps patterns
    let sets = null, repsList = null;
    if ((m = t.match(/(\d+)\s*(?:sets?|x)\s*(?:of\s*)?(\d+)(?:\s*(?:,|\/|-)\s*(\d+))?(?:\s*(?:,|\/)\s*(\d+))?\s*(?:reps?)?/))) { sets = +m[1]; repsList = [ +m[2] ]; if (m[3]) repsList.push(+m[3]); if (m[4]) repsList.push(+m[4]); t = t.replace(m[0], ' '); }
    else if ((m = t.match(/(\d+)\s*reps?\s*(?:x|of|for)?\s*(\d+)\s*sets?/))) { sets = +m[2]; repsList = [+m[1]]; t = t.replace(m[0], ' '); }
    else if ((m = t.match(/(\d+)\s*x\s*(\d+)/))) { sets = +m[1]; repsList = [+m[2]]; t = t.replace(m[0], ' '); }
    // weight
    let weight = null;
    if ((m = t.match(/(\d+(?:\.\d+)?)\s*(kg|lb)\b/))) { weight = +m[1] * (m[2] === 'lb' ? 0.4536 : 1); t = t.replace(m[0], ' '); }
    // remaining numbers: leading count = reps for bodyweight ("7 pull-ups"), or weight if kg omitted
    const nums = [];
    t = t.replace(/(\d+(?:\.\d+)?)/g, (x) => { nums.push(+x); return ' '; });
    t = t.replace(/\b(sets?|reps?|of|for|with|at|the|did|done|x|in|ran|run for|went|jogged|walked|cycled)\b/g, ' ').replace(/\s+/g, ' ').trim();
    let name = t;
    if (/^(ran|run|jog|jogged)$/.test(raw.toLowerCase().split(/\s+/)[0]) && !name) name = 'run';
    if (/^(walk|walked)$/.test(raw.toLowerCase().split(/\s+/)[0]) && !name) name = 'walk';
    if (/^(cycled|cycle|biked)$/.test(raw.toLowerCase().split(/\s+/)[0]) && !name) name = 'cycling';
    const found = matchExercise(s, name);
    const def = found ? found.ex : null;
    if (nums.length) {
      if (sets == null && repsList == null) {
        if (def && def.type === 'bw' || bw) { repsList = [nums[0]]; sets = nums[1] || 1; }
        else if (weight == null && nums.length >= 1 && nums[0] > 0 && !(def && def.type==='cardio')) { weight = nums[0]; if (nums[1]) { repsList = [nums[1]]; sets = nums[2] || 1; } }
      } else if (weight == null && !(def && def.type === 'bw') && !bw && nums[0] >= 1) weight = nums[0];
      else if (sets != null && repsList == null) { repsList = [nums[0]]; }
    }
    if (def) { item.exId = def.id; item.name = def.name; item.matched = true; item.type = def.type; item.matchScore = found.score; }
    else { item.name = name.replace(/\b\w/g, c => c.toUpperCase()) || raw; item.type = bw ? 'bw' : 'weight'; }
    if (def && def.type === 'cardio' || (duration != null && (distance != null || (def && def.type==='cardio')))) {
      item.type = 'cardio';
      item.sets = [{duration: duration != null ? round(duration,1) : null, distance: distance != null ? round(distance,2) : null, weight: weight, done:true}];
    } else {
      if (sets == null) sets = 1;
      if (!repsList) repsList = [null];
      sets = clamp(sets, 1, 20);
      for (let i=0;i<sets;i++) { const r = repsList.length === sets ? repsList[i] : repsList[Math.min(i, repsList.length-1)]; item.sets.push({weight: weight != null ? round(weight,2) : (item.type==='bw' ? 0 : null), reps: r, rir, rest, done:true}); }
      if (duration != null) item.sets.forEach(st => st.duration = round(duration,1));
    }
    item.rir = rir; item.rest = rest;
    out.push(item);
  }
  return out;
}

/* Food text parser: "2 eggs, 100g chicken breast, banana, 1 slice toast" */
function matchFood(s, text){
  const q = normName(text); if (!q) return null;
  const custom = (s.customFoods || []);
  const list = FOODS.concat(custom);
  let best = null, bs = 0;
  const sing = w => w.replace(/(ies)$/,'y').replace(/(oes|ses|s)$/, m => m === 'ies' ? 'y' : 's');
  const qs = q.split(' ').map(sing).join(' ');
  for (const f of list) {
    const names = [f.name].concat(f.aliases || []).map(normName);
    let sc = 0;
    for (const n0 of names) {
      const n = n0.split(' ').map(sing).join(' ');
      if (n === qs) { sc = Math.max(sc, n0 === normName(f.name) ? 1 : 0.99); continue; }
      if (n.startsWith(qs + ' ') || n.startsWith(qs + ',')) sc = Math.max(sc, 0.86 - n.length*0.001);
      else if (n.includes(qs) && qs.length >= 3) sc = Math.max(sc, 0.72 - n.length*0.001);
      else {
        const qt = qs.split(' '), nt = n.replace(/,/g,'').split(' ');
        const hit = qt.filter(t => nt.some(u => u === t || lev(t,u) <= (t.length > 5 ? 2 : 0))).length;
        if (hit) sc = Math.max(sc, hit / qt.length * 0.6 + hit / nt.length * 0.15);
      }
    }
    if (sc > bs) { bs = sc; best = f; }
  }
  return best && bs >= 0.4 ? {food: best, score: bs} : null;
}
const UNIT_G = {g:1, gram:1, grams:1, kg:1000, ml:1, l:1000, oz:28.35, lb:453.6, tbsp:15, tablespoon:15, tsp:5, teaspoon:5, cup:240, glass:250, pint:568, slice:null, slices:null, scoop:null, scoops:null, portion:null, bowl:null, serving:null, piece:null, pieces:null, can:null, tin:null, pot:null, handful:null};
function parseFoodText(s, text){
  const parts = text.replace(/\n|;|\+/g, ',').replace(/\s+and\s+(?=(?:\d|a |an |one|two|half))/gi, ',').split(',').map(x => x.trim()).filter(Boolean);
  const out = [];
  for (const raw of parts) {
    let t = raw.toLowerCase().trim();
    let qty = null, unit = null;
    let m = t.match(/^(\d+(?:\.\d+)?|\d+\/\d+|half|one|two|three|four|five|six|seven|eight|nine|ten|a|an)\s*/);
    if (m) { const q = m[1]; qty = q.includes('/') ? (+q.split('/')[0] / +q.split('/')[1]) : (NUMWORDS[q] != null ? NUMWORDS[q] : +q); t = t.slice(m[0].length); }
    m = t.match(/^(kg|g|grams?|ml|l|oz|lbs?|tbsp|tablespoons?|tsp|teaspoons?|cups?|glass(?:es)?|pints?|slices?|scoops?|portions?|bowls?|servings?|pieces?|cans?|tins?|pots?|handfuls?|rashers?)\b\.?\s*(?:of\s+)?/);
    if (m && t.length > m[0].length) { unit = m[1].replace(/(es|s)$/, x => m[1].startsWith('glass') ? '' : ''); if (m[1].startsWith('glass')) unit = 'glass'; if (m[1] === 'lbs') unit = 'lb'; if (/^rashers?$/.test(m[1])) unit = 'slice'; t = t.slice(m[0].length); }
    // "chicken breast 150g"
    let m2 = t.match(/\s+(\d+(?:\.\d+)?)\s*(kg|g|ml|l|oz)$/);
    if (m2) { qty = +m2[1]; unit = m2[2]; t = t.slice(0, m2.index); }
    const found = matchFood(s, t);
    const item = {raw, query: t, qty: qty == null ? 1 : qty, unit, foodId: null, name: t, grams: 0, matched: !!found};
    if (found) {
      const f = found.food; item.foodId = f.id; item.name = f.name;
      let grams;
      if (unit && UNIT_G[unit] != null) grams = item.qty * UNIT_G[unit] * (unit === 'ml' || unit === 'l' ? 1 : 1);
      else if (unit && /^(slice|scoop|portion|bowl|serving|piece|can|tin|pot|handful)$/.test(unit)) grams = item.qty * f.portion;
      else grams = item.qty * (qty == null && !unit ? f.portion : f.portion);
      if (qty != null && !unit && qty >= 10 && f.portion < 10) grams = qty; // "30 almonds"? unlikely; keep
      item.grams = round(grams, 1);
      Object.assign(item, foodMacros(f, item.grams));
    }
    out.push(item);
  }
  return out;
}
function foodMacros(f, grams){ const k = grams/100; return {kcal: f.kcal*k, p: f.p*k, c: f.c*k, f: f.f*k, fib: (f.fib||0)*k}; }
function foodById(s, id){ return FOODS.find(f => f.id === id) || (s.customFoods || []).find(f => f.id === id) || null; }
