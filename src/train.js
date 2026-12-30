
/* ===== Training ===== */
let TRAIN_TAB = 'log';
function draft(){ return S().activeWorkout || null; }
function startWorkout(routine){
  const s = S();
  if (s.activeWorkout) { go('train'); return; }
  s.activeWorkout = { id: uid(), ts: Date.now(), date: dayKey(), name: routine ? routine.name : 'Workout', exercises: [], notes: '' };
  if (routine) routine.items.forEach(it => { const def = findExercise(s, it.exId); if (!def) return; s.activeWorkout.exercises.push(newWorkoutExercise(def, it.sets || 3)); });
  save(); TRAIN_TAB = 'log'; go('train');
}
function newWorkoutExercise(def, n){
  const sets = []; for (let i=0;i<(n||3);i++) sets.push(def.type === 'cardio' ? {duration: null, distance: null, done: false} : {weight: null, reps: null, rir: null, done: false});
  return { exId: def.id, name: def.name, type: def.type, sets, rest: 90 };
}
function prevPerformance(s, exId, name){
  const h = exerciseHistory(s, exId, name).filter(x => !s.activeWorkout || x.w.id !== s.activeWorkout.id);
  return h.length ? h[h.length-1] : null;
}
function renderTrain(el){
  const s = S(); const d = draft();
  let h = '<div class="row between" style="margin:2px 2px 12px"><div><div class="h-eyebrow">Training</div><div class="big" style="font-size:19px;letter-spacing:.06em">' + (d ? 'SESSION IN PROGRESS' : 'WORKOUT LOG') + '</div></div></div>';
  if (d) { h += renderActive(s, d); el.innerHTML = h; return; }
  h += '<div class="seg" style="margin-bottom:12px">' + [['log','Log'],['routines','Routines'],['library','Library'],['history','History']].map(([k,l]) => '<button data-ttab="' + k + '" class="' + (TRAIN_TAB===k?'on':'') + '">' + l + '</button>').join('') + '</div>';
  if (TRAIN_TAB === 'log') {
    h += '<button class="btn pri block" id="startW" style="margin-bottom:12px">▶ Start empty workout</button>';
    h += '<div class="card glow"><div class="row between"><h3>Log with text</h3><span class="tag e">Smart parser</span></div><p class="muted small" style="margin:4px 0 8px">Type your session naturally. You can check and edit before saving.</p><textarea id="nlText" rows="3" placeholder="Bench press 70kg 3 sets of 10, incline dumbbell press 24kg each 3 sets of 8 and 7 pull-ups"></textarea><button class="btn block" id="nlParse" style="margin-top:8px">Convert to workout</button></div>';
    const wk = s.workouts.filter(w => w.date >= addDays(dayKey(), -6));
    h += '<div class="grid3"><div class="stat"><div class="k">Sessions · 7d</div><div class="v">' + wk.length + '</div></div><div class="stat"><div class="k">Volume · 7d</div><div class="v">' + fmt(wk.reduce((a,w)=>a+workoutVolume(w),0)) + '<small>kg</small></div></div><div class="stat"><div class="k">Sets · 7d</div><div class="v">' + wk.reduce((a,w)=>a+workoutSets(w),0) + '</div></div></div>';
    if (s.routines.length) { h += '<div class="sec"><h2>Quick start</h2></div><div class="chips">' + s.routines.map(r => '<button class="chip" data-startroutine="' + r.id + '">▶ ' + esc(r.name) + '</button>').join('') + '</div>'; }
    const recent = s.workouts.slice().sort((a,b) => b.ts - a.ts).slice(0, 3);
    h += '<div class="sec"><h2>Recent sessions</h2>' + (s.workouts.length > 3 ? '<button class="link" data-ttab="history">See all</button>' : '') + '</div>';
    h += recent.length ? '<div class="card list">' + recent.map(w => workoutRow(w)).join('') + '</div>' : '<div class="empty">No workouts yet. Start a session or log one with text.</div>';
  } else if (TRAIN_TAB === 'routines') {
    h += '<button class="btn pri block" id="newRoutine" style="margin-bottom:12px">+ Create routine</button>';
    h += s.routines.length ? s.routines.map(r => '<div class="card"><div class="row between"><div><h3>' + esc(r.name) + '</h3><small class="muted">' + r.items.length + ' exercises · ' + r.items.reduce((a,i)=>a+(i.sets||3),0) + ' sets</small></div><button class="btn sm pri" data-startroutine="' + r.id + '">Start</button></div><div class="muted small" style="margin-top:6px">' + r.items.map(i => esc((findExercise(s, i.exId)||{}).name || '')).join(' · ') + '</div><div class="row" style="margin-top:8px"><button class="btn sm" data-editroutine="' + r.id + '">Edit</button><button class="btn sm danger" data-delroutine="' + r.id + '">Delete</button></div></div>').join('') : '<div class="empty">No routines yet. Create one to start sessions faster.</div>';
  } else if (TRAIN_TAB === 'library') {
    h += '<div class="field"><input id="libSearch" placeholder="Search ' + allExercises(s).length + ' exercises…" autocomplete="off"></div><div class="chips" id="libFilters" style="margin-bottom:10px">' + [['','All'],['chest','Chest'],['lats','Back'],['side_delts','Shoulders'],['biceps','Arms'],['quads','Legs'],['abs','Core'],['cardio','Cardio']].map(([k,l]) => '<button class="chip' + ((LIB_FILTER===k)?' on':'') + '" data-libf="' + k + '">' + l + '</button>').join('') + '</div>';
    h += '<button class="btn block" id="newCustomEx" style="margin-bottom:10px">+ Custom exercise</button><div class="card list" id="libList">' + libListHtml(s, '', LIB_FILTER) + '</div>';
  } else {
    const list = s.workouts.slice().sort((a,b) => b.ts - a.ts);
    h += list.length ? '<div class="card list">' + list.map(w => workoutRow(w)).join('') + '</div>' : '<div class="empty">No workouts logged yet.</div>';
  }
  el.innerHTML = h;
}
let LIB_FILTER = '';
function libListHtml(s, q, f){
  let list = allExercises(s);
  if (q) list = list.filter(x => normName(x.name).includes(normName(q)) || x.primary.some(m => MUSCLES[m] && normName(MUSCLES[m].name).includes(normName(q))));
  if (f === 'cardio') list = list.filter(x => x.type === 'cardio');
  else if (f === 'lats') list = list.filter(x => x.primary.some(m => ['lats','upper_back','lower_back','traps'].includes(m)));
  else if (f === 'biceps') list = list.filter(x => x.primary.some(m => ['biceps','triceps','forearms'].includes(m)));
  else if (f === 'quads') list = list.filter(x => x.primary.some(m => ['quads','hamstrings','glutes','calves','adductors'].includes(m)));
  else if (f === 'side_delts') list = list.filter(x => x.primary.some(m => ['front_delts','side_delts','rear_delts'].includes(m)));
  else if (f) list = list.filter(x => x.primary.includes(f));
  if (!list.length) return '<div class="empty">No exercises found.</div>';
  return list.map(x => '<button class="li" data-libex="' + x.id + '" style="width:100%;text-align:left"><div class="grow"><b>' + esc(x.name) + (x.custom ? ' <span class="tag p">Custom</span>' : '') + '</b><small>' + x.primary.map(m => MUSCLES[m].name).join(', ') + ' · ' + x.equipment + '</small></div><span class="muted">›</span></button>').join('');
}
function workoutRow(w){ return '<button class="li" data-vieww="' + w.id + '" style="width:100%;text-align:left"><div class="grow"><b>' + esc(w.name || 'Workout') + '</b><small>' + fmtDate(w.date, {weekday:'short', day:'numeric', month:'short'}) + ' · ' + w.exercises.length + ' exercises · ' + fmt(workoutVolume(w)) + ' kg · ' + workoutMinutes(w) + ' min</small></div>' + (w.prs && w.prs.length ? '<span class="tag p">' + w.prs.length + ' PR</span>' : '') + '<span class="muted">›</span></button>'; }

function renderActive(s, d){
  const mins = Math.max(0, Math.round((Date.now() - d.ts)/60000));
  let h = '<div class="card glow"><div class="row between"><input id="wName" value="' + esc(d.name) + '" style="font-weight:700;background:transparent;border:0;padding:4px 0;width:60%"><span class="big" id="wClock" style="color:var(--cyan2)">' + mins + ' min</span></div><div class="row between small muted"><span>' + d.exercises.length + ' exercises · ' + workoutSets(d) + ' sets done</span><span>' + fmt(workoutVolume(d)) + ' kg volume</span></div></div>';
  d.exercises.forEach((ex, i) => { h += activeExHtml(s, ex, i); });
  h += '<div class="grid2"><button class="btn" id="addEx">+ Add exercise</button><button class="btn" id="nlAdd">✎ Add by text</button></div>';
  h += '<div class="row" style="margin-top:12px"><button class="btn danger" id="cancelW">Discard</button><button class="btn pri block" id="finishW">Finish workout</button></div>';
  return h;
}
function activeExHtml(s, ex, i){
  const def = findExercise(s, ex.exId) || {};
  const prev = prevPerformance(s, ex.exId, ex.name);
  const cardio = ex.type === 'cardio';
  let h = '<div class="excard" data-i="' + i + '"><div class="ttl"><div><b>' + esc(ex.name) + '</b><div class="xs muted">' + (def.primary || []).map(m => MUSCLES[m].name).join(', ') + (prev ? ' · Last: ' + prevSummary(prev.ex) : ' · First time') + '</div></div><button class="btn sm" data-exmenu="' + i + '">•••</button></div>';
  if (cardio) {
    h += '<div class="hd cardio"><span>#</span><span>Minutes</span><span>Km</span><span>Done</span><span></span></div>';
    ex.sets.forEach((st, j) => { h += '<div class="setrow cardio"><span class="n">' + (j+1) + '</span><input type="number" inputmode="decimal" data-set="' + i + ':' + j + ':duration" value="' + (st.duration ?? '') + '"><input type="number" inputmode="decimal" data-set="' + i + ':' + j + ':distance" value="' + (st.distance ?? '') + '"><button class="chk' + (st.done ? ' on' : '') + '" data-done="' + i + ':' + j + '">✓</button><button class="muted" data-delset="' + i + ':' + j + '">✕</button></div>'; });
  } else {
    h += '<div class="hd"><span>#</span><span>' + (ex.type === 'bw' ? 'Added kg' : 'kg') + '</span><span>Reps</span><span>RIR</span><span></span></div>';
    ex.sets.forEach((st, j) => { const ps = prev && prev.ex.sets[j]; h += '<div class="setrow"><span class="n">' + (j+1) + '</span><input type="number" inputmode="decimal" data-set="' + i + ':' + j + ':weight" value="' + (st.weight ?? '') + '" placeholder="' + (ps && ps.weight != null ? ps.weight : '–') + '"><input type="number" inputmode="numeric" data-set="' + i + ':' + j + ':reps" value="' + (st.reps ?? '') + '" placeholder="' + (ps && ps.reps != null ? ps.reps : '–') + '"><select data-set="' + i + ':' + j + ':rir" style="padding:9px 4px;text-align:center;background-image:none"><option value="">–</option>' + [0,1,2,3,4,5].map(r => '<option value="' + r + '"' + (st.rir === r ? ' selected' : '') + '>' + r + (r===5?'+':'') + '</option>').join('') + '</select><button class="chk' + (st.done ? ' on' : '') + '" data-done="' + i + ':' + j + '">✓</button></div>'; });
    h += '<div class="row between" style="margin-top:6px"><span class="xs muted">RIR = reps left in reserve (0 = failure)</span><button class="btn sm" data-delset="' + i + ':' + (ex.sets.length-1) + '">− Remove set</button></div>';
  }
  h += '<div class="row" style="margin-top:8px"><button class="btn sm block" data-addset="' + i + '">+ Add set</button>' + (!cardio ? '<button class="btn sm" data-rest="' + i + '">Rest ' + (ex.rest || 90) + 's</button>' : '') + '</div></div>';
  return h;
}
function prevSummary(ex){ return ex.sets.filter(st => st.done !== false).map(st => ex.type === 'cardio' ? ((st.duration||0) + ' min' + (st.distance ? ' / ' + st.distance + ' km' : '')) : ((st.weight ? st.weight + 'kg' : 'BW') + '×' + (st.reps ?? '–'))).join(', '); }

/* rest timer */
const TIMER = { end: 0, int: null, total: 0 };
function startRest(sec){ TIMER.end = Date.now() + sec*1000; TIMER.total = sec; $('#timer').classList.add('on'); clearInterval(TIMER.int); TIMER.int = setInterval(tickRest, 250); tickRest(); }
function tickRest(){ const left = Math.max(0, Math.ceil((TIMER.end - Date.now())/1000)); $('#timerVal').textContent = Math.floor(left/60) + ':' + String(left%60).padStart(2,'0'); if (left <= 0) { clearInterval(TIMER.int); $('#timer').classList.remove('on'); toast('Rest complete. Next set.'); try { navigator.vibrate && navigator.vibrate([120,60,120]); } catch(e){} } }
$('#timer').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'stop') { clearInterval(TIMER.int); $('#timer').classList.remove('on'); } else { TIMER.end += (+b.dataset.t)*1000; tickRest(); } });

/* exercise picker sheet */
function pickExerciseSheet(onPick, title){
  openSheet('<h2>' + esc(title || 'Add exercise') + '</h2><input id="pickSearch" placeholder="Search exercises…" autocomplete="off"><div class="card list" id="pickList" style="margin-top:10px">' + libListHtml(S(), '', '') + '</div>');
  const panel = $('#sheetPanel');
  panel.oninput = e => { if (e.target.id === 'pickSearch') $('#pickList').innerHTML = libListHtml(S(), e.target.value, ''); };
  panel.onclick = e => { const b = e.target.closest('[data-libex]'); if (!b) return; closeSheet(); onPick(findExercise(S(), b.dataset.libex)); };
}

/* natural language confirm sheet */
function nlConfirmSheet(items, onSave, saveLabel){
  const s = S();
  const draw = () => {
    let h = '<h2>Check your workout</h2><p class="muted small">Parsed from your text. Tap any value to edit, or change the matched exercise.</p>';
    items.forEach((it, i) => {
      h += '<div class="excard"><div class="ttl"><div style="flex:1"><select data-nlx="' + i + '">' + (it.exId ? '' : '<option value="">Unmatched: ' + esc(it.name) + '</option>') + allExercises(s).slice().sort((a,b)=>a.name.localeCompare(b.name)).map(x => '<option value="' + x.id + '"' + (x.id === it.exId ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>' + (it.matched && it.matchScore < 0.8 ? '<div class="xs" style="color:var(--warn)">Closest match for “' + esc(it.raw) + '”</div>' : '<div class="xs muted">“' + esc(it.raw) + '”</div>') + '</div><button class="btn sm" data-nldel="' + i + '">✕</button></div>';
      if (it.type === 'cardio') { const st = it.sets[0] || {}; h += '<div class="grid2"><div><label class="f">Minutes</label><input type="number" inputmode="decimal" data-nlc="' + i + ':duration" value="' + (st.duration ?? '') + '"></div><div><label class="f">Distance (km)</label><input type="number" inputmode="decimal" data-nlc="' + i + ':distance" value="' + (st.distance ?? '') + '"></div></div>'; }
      else { h += '<div class="hd"><span>#</span><span>kg</span><span>Reps</span><span>RIR</span><span></span></div>' + it.sets.map((st, j) => '<div class="setrow"><span class="n">' + (j+1) + '</span><input type="number" inputmode="decimal" data-nls="' + i + ':' + j + ':weight" value="' + (st.weight ?? '') + '"><input type="number" inputmode="numeric" data-nls="' + i + ':' + j + ':reps" value="' + (st.reps ?? '') + '"><input type="number" inputmode="numeric" data-nls="' + i + ':' + j + ':rir" value="' + (st.rir ?? '') + '" placeholder="–"><button class="muted" data-nldelset="' + i + ':' + j + '">✕</button></div>').join('') + '<button class="btn sm" data-nladdset="' + i + '">+ Set</button>' + (it.each ? '<span class="xs muted" style="margin-left:8px">Weight per dumbbell</span>' : ''); }
      h += '</div>';
    });
    h += '<button class="btn pri block" id="nlSave">' + esc(saveLabel || 'Save workout') + '</button>';
    $('#sheetPanel').innerHTML = '<div class="grab"></div>' + h;
  };
  openSheet(''); draw();
  const panel = $('#sheetPanel');
  panel.oninput = e => {
    const t = e.target; let m;
    if ((m = t.dataset.nls)) { const [i,j,k] = m.split(':'); items[i].sets[j][k] = t.value === '' ? null : +t.value; }
    if ((m = t.dataset.nlc)) { const [i,k] = m.split(':'); items[i].sets[0][k] = t.value === '' ? null : +t.value; }
  };
  panel.onchange = e => { if (e.target.dataset.nlx != null) { const it = items[+e.target.dataset.nlx]; const def = findExercise(s, e.target.value); if (def) { it.exId = def.id; it.name = def.name; it.matched = true; const wasCardio = it.type === 'cardio'; it.type = def.type; if (def.type === 'cardio' && !wasCardio) it.sets = [{duration: null, distance: null}]; if (def.type !== 'cardio' && wasCardio) it.sets = [{weight: null, reps: null, rir: null}]; draw(); } } };
  panel.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.nldel != null) { items.splice(+t.dataset.nldel, 1); draw(); }
    else if (t.dataset.nldelset) { const [i,j] = t.dataset.nldelset.split(':').map(Number); items[i].sets.splice(j, 1); draw(); }
    else if (t.dataset.nladdset != null) { const it = items[+t.dataset.nladdset]; const last = it.sets[it.sets.length-1] || {weight:null, reps:null, rir:null}; it.sets.push(Object.assign({}, last)); draw(); }
    else if (t.id === 'nlSave') { if (!items.length) { toast('Nothing to save.'); return; } if (items.some(it => !it.exId)) { toast('Choose an exercise for unmatched entries.'); return; } closeSheet(); onSave(items); }
  };
}
function itemsToExercises(items){
  return items.map(it => ({ exId: it.exId, name: it.name, type: it.type, rest: it.rest || 90, sets: it.sets.map(st => Object.assign({}, st, {done: true})) }));
}

/* finish + report */
function finishWorkout(w, fromText){
  const s = S();
  w.exercises = w.exercises.map(ex => Object.assign({}, ex, {sets: ex.sets.filter(st => st.done !== false && (ex.type === 'cardio' ? (st.duration || st.distance) : (st.reps != null || st.weight != null)))})).filter(ex => ex.sets.length);
  if (!w.exercises.length) { toast('Log at least one completed set.'); return; }
  w.endTs = w.endTs || Date.now();
  if (!w.duration) w.duration = Math.max(1, Math.round((w.endTs - w.ts)/60000));
  w.prs = detectPRs(s, w);
  s.workouts.push(w);
  delete s.activeWorkout;
  const xp = awardWorkoutXP(s, w);
  save();
  showReport(w, xp, true);
}
function showReport(w, xp, animate){
  const s = S();
  const ms = muscleState(s, (w.endTs || w.ts) + 60000);
  const stim = {};
  w.exercises.forEach(ex => { const def = findExercise(s, ex.exId) || findExerciseByName(s, ex.name); if (!def) return; const n = ex.sets.length; def.primary.forEach(m => stim[m] = Math.max(stim[m] || 0, 2)); def.secondary.forEach(m => stim[m] = Math.max(stim[m] || 0, 1)); });
  const activation = {}; for (const m in stim) activation[m] = stim[m] === 2 ? 'primary' : 'secondary';
  const vol = workoutVolume(w), sets = workoutSets(w), kcal = workoutKcal(s, w);
  const ws = weeklySets(s, w.date);
  const under = MUSCLE_IDS.filter(m => !['neck','serratus','tibialis','hip_flexors','adductors','forearms'].includes(m) && ws[m] < 6).sort((a,b) => ws[a] - ws[b]);
  const fatigued = MUSCLE_IDS.filter(m => ms[m].fatigue >= 0.4).sort((a,b) => ms[b].fatigue - ms[a].fatigue);
  const prevW = s.workouts.filter(x => x.id !== w.id && x.ts < w.ts).sort((a,b) => b.ts - a.ts)[0];
  let h = '<div class="full on" id="report"><div class="wrap" style="padding-top:calc(var(--safe-t) + 16px)"><div style="text-align:center;margin-bottom:12px"><div class="h-eyebrow">Session complete</div><div class="big" style="font-size:24px;letter-spacing:.12em;margin-top:4px">' + esc(w.name || 'WORKOUT').toUpperCase() + '</div><div class="muted small">' + fmtDate(w.date, {weekday:'long', day:'numeric', month:'long'}) + (xp ? ' · <b style="color:var(--cyan2)">+' + xp + ' XP</b>' : '') + '</div></div>';
  h += '<div class="card glow" style="display:flex;gap:4px"><div style="width:48%">' + renderBody({view:'front'}).replace('class="bodysvg"', 'class="bodysvg" data-rep="1"') + '</div><div style="width:48%">' + renderBody({view:'back'}).replace('class="bodysvg"', 'class="bodysvg" data-rep="1"') + '</div></div>';
  h += '<div class="legend" style="justify-content:center;margin:-4px 0 12px"><span><i style="background:#ff3b5c"></i>Primary</span><span><i style="background:#ffb547"></i>Secondary</span></div>';
  h += '<div class="grid3"><div class="stat"><div class="k">Volume</div><div class="v" style="font-size:18px">' + fmt(vol) + '<small>kg</small></div></div><div class="stat"><div class="k">Sets</div><div class="v" style="font-size:18px">' + sets + '</div></div><div class="stat"><div class="k">Calories <span class="tag e">Est.</span></div><div class="v" style="font-size:18px">' + fmt(kcal) + '</div></div></div>';
  if (prevW) { const pv = workoutVolume(prevW); h += '<p class="muted small" style="margin:8px 2px">Previous session (' + fmtDate(prevW.date) + '): ' + fmt(pv) + ' kg volume. ' + (pv ? (vol >= pv ? 'Up ' : 'Down ') + Math.abs(Math.round((vol-pv)/pv*100)) + '%.' : '') + '</p>'; }
  if (w.prs && w.prs.length) h += '<div class="card" style="border-color:rgba(139,108,255,.5)"><h3>🏆 Personal records</h3>' + w.prs.map(p => '<div class="li"><div class="grow"><b>' + esc(p.name) + '</b><small>' + p.type + ' · previous ' + p.prev + '</small></div><b class="big" style="color:#c9b6ff">' + p.value + '</b></div>').join('') + '</div>';
  // strength progression + next time
  h += '<div class="sec"><h2>Exercises and next time</h2></div><div class="card list">';
  w.exercises.forEach(ex => {
    const def = findExercise(s, ex.exId) || findExerciseByName(s, ex.name);
    const best = Math.max(0, ...ex.sets.map(st => e1rm(st.weight, st.reps)));
    const hist = exerciseHistory(s, ex.exId, ex.name, w.ts).filter(x => x.w.id !== w.id);
    const prevBest = hist.length ? bestOf(hist).e1rm : 0;
    const nx = suggestNext(s, ex, def);
    h += '<div class="li"><div class="grow"><b>' + esc(ex.name) + '</b><small>' + prevSummary(ex) + '</small>' + (nx ? '<small style="color:var(--cyan2);display:block">Next: ' + esc(nx.text) + '</small>' : '') + '</div>' + (best ? '<div style="text-align:right"><div class="big" style="font-size:14px">' + round(best,1) + '<small class="muted"> kg e1RM</small></div>' + (prevBest ? '<small class="' + (best >= prevBest ? '' : 'muted') + '" style="color:' + (best >= prevBest ? 'var(--good)' : 'var(--warn)') + '">' + (best >= prevBest ? '▲' : '▼') + ' ' + round(Math.abs(best - prevBest),1) + '</small>' : '<small class="muted">baseline</small>') + '</div>' : '') + '</div>';
  });
  h += '</div>';
  h += '<div class="sec"><h2>Fatigue and recovery</h2><span class="tag e">Estimated</span></div><div class="card">';
  const trained = Object.keys(stim).sort((a,b) => ms[b].fatigue - ms[a].fatigue);
  h += trained.map(m => '<div style="margin-bottom:8px"><div class="row between small"><span>' + MUSCLES[m].name + '</span><span class="muted">' + recoveryLabel(ms[m].fatigue) + ' · ~' + Math.round(ms[m].fatigue * (RECOVERY_HOURS[m]||48)) + ' h</span></div><div class="bar ' + (ms[m].fatigue >= .7 ? 'r' : ms[m].fatigue >= .4 ? 'w' : '') + '"><i style="width:' + Math.round(ms[m].fatigue*100) + '%"></i></div></div>').join('') || '<p class="muted small">No muscle data.</p>';
  h += '<p class="muted small" style="margin:6px 0 0">' + (fatigued.length ? 'Give ' + fatigued.slice(0,3).map(m => MUSCLES[m].name.toLowerCase()).join(', ') + ' time to recover before training them hard again. ' : '') + 'Recovery estimates use sets, effort and time since training. Sleep, food and stress also matter.</p></div>';
  h += '<div class="sec"><h2>Weekly muscle balance</h2><span class="muted xs">sets · last 7 days</span></div><div class="card">' + weeklyBalanceHtml(ws) + (under.length ? '<p class="muted small">Undertrained this week: <b style="color:var(--warn)">' + under.slice(0,4).map(m => MUSCLES[m].name).join(', ') + '</b>.</p>' : '<p class="muted small">All major muscle groups have solid weekly volume.</p>') + '</div>';
  h += '<div class="row"><button class="btn" id="repDelete">Delete</button><button class="btn pri block" id="repClose">Done</button></div></div></div>';
  const holder = document.createElement('div'); holder.innerHTML = h; document.body.appendChild(holder.firstChild);
  const rep = $('#report');
  rep.querySelectorAll('[data-rep]').forEach(svg => paintBody(svg, 'activation', {activation}));
  $('#repClose').onclick = () => { rep.remove(); go('body'); if (w.prs && w.prs.length && animate) celebrate(w.prs); };
  $('#repDelete').onclick = async () => { if (await confirmSheet('Delete workout?', 'This removes the session from your history.', 'Delete', true)) { S().workouts = S().workouts.filter(x => x.id !== w.id); S().xpLog = S().xpLog.filter(x => x.ref !== w.id); save(); rep.remove(); render(); } };
  if (animate && xp) xpFloat(xp);
}
function weeklyBalanceHtml(ws){
  const groups = ['chest','lats','upper_back','front_delts','side_delts','rear_delts','biceps','triceps','quads','hamstrings','glutes','calves','abs'];
  return groups.map(m => { const v = ws[m]; const pct = clamp(v / 24 * 100, 0, 100); const cls = v > 22 ? 'r' : v >= 10 ? 'g' : v >= 5 ? 'w' : 'r'; return '<div style="margin-bottom:7px"><div class="row between small"><span>' + MUSCLES[m].name + '</span><span class="muted">' + round(v,1) + '</span></div><div class="bar ' + cls + '" style="position:relative"><i style="width:' + pct + '%"></i><span style="position:absolute;left:' + (10/24*100) + '%;top:0;bottom:0;width:1px;background:rgba(255,255,255,.35)"></span><span style="position:absolute;left:' + (20/24*100) + '%;top:0;bottom:0;width:1px;background:rgba(255,255,255,.35)"></span></div></div>'; }).join('') + '<div class="xs muted">Markers show the evidence-based 10–20 weekly sets range.</div>';
}

/* train events */
$('#s-train').addEventListener('click', async e => {
  const s = S(); const d = draft();
  const tb = e.target.closest('[data-ttab]'); if (tb) { TRAIN_TAB = tb.dataset.ttab; renderTrain($('#s-train')); return; }
  if (e.target.closest('#startW')) { startWorkout(); return; }
  const sr = e.target.closest('[data-startroutine]'); if (sr) { startWorkout(s.routines.find(r => r.id === sr.dataset.startroutine)); return; }
  if (e.target.closest('#nlParse')) { const t = $('#nlText').value.trim(); if (!t) { toast('Type your workout first.'); return; } const items = parseWorkoutText(s, t); nlConfirmSheet(items, its => { const w = {id: uid(), ts: Date.now() - 45*60000, endTs: Date.now(), date: dayKey(), name: 'Workout', exercises: itemsToExercises(its), source: 'text'}; finishWorkout(w, true); }); return; }
  const vw = e.target.closest('[data-vieww]'); if (vw) { const w = s.workouts.find(x => x.id === vw.dataset.vieww); if (w) showReport(w, 0, false); return; }
  if (e.target.closest('#newRoutine')) { editRoutine(null); return; }
  const er = e.target.closest('[data-editroutine]'); if (er) { editRoutine(s.routines.find(r => r.id === er.dataset.editroutine)); return; }
  const dr = e.target.closest('[data-delroutine]'); if (dr) { if (await confirmSheet('Delete routine?', 'Your logged workouts stay.', 'Delete', true)) { s.routines = s.routines.filter(r => r.id !== dr.dataset.delroutine); save(); renderTrain($('#s-train')); } return; }
  const lf = e.target.closest('[data-libf]'); if (lf) { LIB_FILTER = lf.dataset.libf; renderTrain($('#s-train')); return; }
  if (e.target.closest('#newCustomEx')) { customExerciseSheet(); return; }
  const lx = e.target.closest('[data-libex]'); if (lx) { exerciseDetailSheet(lx.dataset.libex); return; }
  if (!d) return;
  if (e.target.closest('#addEx')) { pickExerciseSheet(def => { d.exercises.push(newWorkoutExercise(def, 3)); save(); renderTrain($('#s-train')); }); return; }
  if (e.target.closest('#nlAdd')) { openSheet('<h2>Add by text</h2><textarea id="nlText2" rows="3" placeholder="Lat pulldown 55kg 3 sets of 10, cable row 50kg 3x12"></textarea><button class="btn pri block" id="nlParse2" style="margin-top:8px">Convert</button>'); $('#sheetPanel').onclick = ev => { if (ev.target.id === 'nlParse2') { const t = $('#nlText2').value.trim(); if (!t) return; const items = parseWorkoutText(s, t); nlConfirmSheet(items, its => { d.exercises.push(...itemsToExercises(its).map(x => Object.assign(x, {sets: x.sets.map(st => Object.assign(st, {done:false}))}))); save(); renderTrain($('#s-train')); }, 'Add to session'); } }; return; }
  if (e.target.closest('#cancelW')) { if (await confirmSheet('Discard workout?', 'This session will not be saved.', 'Discard', true)) { delete s.activeWorkout; save(); renderTrain($('#s-train')); } return; }
  if (e.target.closest('#finishW')) { const anyDone = d.exercises.some(ex => ex.sets.some(st => st.done)); if (!anyDone) { const ok = await confirmSheet('No sets ticked', 'Mark all entered sets as completed and finish?', 'Finish'); if (!ok) return; d.exercises.forEach(ex => ex.sets.forEach(st => { if (st.reps != null || st.weight != null || st.duration) st.done = true; })); } finishWorkout(d); return; }
  const dn = e.target.closest('[data-done]'); if (dn) { const [i,j] = dn.dataset.done.split(':').map(Number); const st = d.exercises[i].sets[j]; st.done = !st.done; if (st.done) { if (st.weight == null && dn.parentElement.querySelector('[data-set$=":weight"]')) { const inp = dn.parentElement.querySelector('[data-set$=":weight"]'); if (inp.placeholder && inp.placeholder !== '–') { st.weight = +inp.placeholder; } else if (d.exercises[i].type === 'bw') st.weight = 0; } if (st.reps == null) { const inp = dn.parentElement.querySelector('[data-set$=":reps"]'); if (inp && inp.placeholder && inp.placeholder !== '–') st.reps = +inp.placeholder; } haptic(); if (d.exercises[i].type !== 'cardio') startRest(d.exercises[i].rest || 90); } save(); renderTrain($('#s-train')); return; }
  const as = e.target.closest('[data-addset]'); if (as) { const ex = d.exercises[+as.dataset.addset]; const last = ex.sets[ex.sets.length-1]; ex.sets.push(ex.type === 'cardio' ? {duration:null, distance:null, done:false} : {weight: last ? last.weight : null, reps: last ? last.reps : null, rir: null, done:false}); save(); renderTrain($('#s-train')); return; }
  const ds = e.target.closest('[data-delset]'); if (ds) { const [i,j] = ds.dataset.delset.split(':').map(Number); d.exercises[i].sets.splice(j, 1); if (!d.exercises[i].sets.length) d.exercises.splice(i, 1); save(); renderTrain($('#s-train')); return; }
  const rs = e.target.closest('[data-rest]'); if (rs) { startRest(d.exercises[+rs.dataset.rest].rest || 90); return; }
  const em = e.target.closest('[data-exmenu]'); if (em) { const i = +em.dataset.exmenu; const ex = d.exercises[i]; openSheet('<h2>' + esc(ex.name) + '</h2><div class="field"><label class="f">Rest between sets (seconds)</label><input type="number" id="restIn" value="' + (ex.rest || 90) + '"></div><div class="field"><label class="f">Rep range for progression (min – max)</label><div class="grid2"><input type="number" id="rrMin" value="' + (ex.repMin || 8) + '"><input type="number" id="rrMax" value="' + (ex.repMax || 12) + '"></div></div><div class="row"><button class="btn danger" id="rmEx">Remove exercise</button><button class="btn pri block" id="saveEx">Save</button></div>'); $('#sheetPanel').onclick = ev => { if (ev.target.id === 'saveEx') { ex.rest = +$('#restIn').value || 90; ex.repMin = +$('#rrMin').value || 8; ex.repMax = +$('#rrMax').value || 12; save(); closeSheet(); renderTrain($('#s-train')); } if (ev.target.id === 'rmEx') { d.exercises.splice(i, 1); save(); closeSheet(); renderTrain($('#s-train')); } }; return; }
});
$('#s-train').addEventListener('input', e => {
  const d = draft(); const t = e.target;
  if (t.id === 'libSearch') { $('#libList').innerHTML = libListHtml(S(), t.value, LIB_FILTER); return; }
  if (!d) return;
  if (t.id === 'wName') { d.name = t.value; save(); return; }
  if (t.dataset.set) { const [i,j,k] = t.dataset.set.split(':'); d.exercises[+i].sets[+j][k] = t.value === '' ? null : +t.value; save(); }
});
setInterval(() => { const c = $('#wClock'); const d = S() && draft(); if (c && d) c.textContent = Math.max(0, Math.round((Date.now() - d.ts)/60000)) + ' min'; }, 30000);

function exerciseDetailSheet(id){
  const s = S(); const def = findExercise(s, id); if (!def) return;
  const hist = exerciseHistory(s, def.id, def.name);
  const best = bestOf(hist);
  const act = {}; def.primary.forEach(m => act[m] = 'primary'); def.secondary.forEach(m => act[m] = 'secondary');
  openSheet('<h2>' + esc(def.name) + '</h2><div class="card" style="display:flex;justify-content:center;gap:4px"><div style="width:46%;height:260px;display:grid;place-items:center">' + renderBody({view:'front'}) + '</div><div style="width:46%;height:260px;display:grid;place-items:center">' + renderBody({view:'back'}) + '</div></div>' +
    '<p class="small"><b style="color:#ff6b85">Primary:</b> ' + (def.primary.map(m => MUSCLES[m].name).join(', ') || '–') + '<br><b style="color:#ffc46b">Secondary:</b> ' + (def.secondary.map(m => MUSCLES[m].name).join(', ') || '–') + '<br><span class="muted">Equipment: ' + def.equipment + ' · MET ' + def.met + '</span></p>' +
    (hist.length ? '<div class="grid2"><div class="stat"><div class="k">Best e1RM <span class="tag e">Est.</span></div><div class="v">' + round(best.e1rm,1) + '<small>kg</small></div></div><div class="stat"><div class="k">Sessions</div><div class="v">' + hist.length + '</div></div></div><div class="sec"><h2>History</h2></div><div class="list">' + hist.slice(-8).reverse().map(x => '<div class="li"><div class="grow"><b>' + fmtDate(x.w.date) + '</b><small>' + prevSummary(x.ex) + '</small></div></div>').join('') + '</div>' : '<div class="empty">No history for this exercise yet.</div>') +
    (draft() ? '<button class="btn pri block" id="addThisEx" style="margin-top:10px">Add to current session</button>' : '') + (def.custom ? '<button class="btn danger block" id="delCustomEx" style="margin-top:8px">Delete custom exercise</button>' : ''));
  $$('#sheetPanel .bodysvg').forEach(svg => paintBody(svg, 'activation', {activation: act}));
  $('#sheetPanel').onclick = async ev => { if (ev.target.id === 'addThisEx') { draft().exercises.push(newWorkoutExercise(def, 3)); save(); closeSheet(); renderTrain($('#s-train')); } if (ev.target.id === 'delCustomEx') { s.customExercises = s.customExercises.filter(x => x.id !== id); save(); closeSheet(); renderTrain($('#s-train')); } };
}
function customExerciseSheet(){
  const opts = MUSCLE_IDS.map(m => '<option value="' + m + '">' + MUSCLES[m].name + '</option>').join('');
  openSheet('<h2>Custom exercise</h2><div class="field"><label class="f">Name</label><input id="cxName" placeholder="e.g. Cable Y-raise"></div><div class="grid2"><div class="field"><label class="f">Primary muscle</label><select id="cxP">' + opts + '</select></div><div class="field"><label class="f">Secondary muscle</label><select id="cxS"><option value="">None</option>' + opts + '</select></div></div><div class="grid2"><div class="field"><label class="f">Equipment</label><select id="cxE">' + ['barbell','dumbbell','machine','cable','bodyweight','kettlebell','band','smith','other'].map(x => '<option>' + x + '</option>').join('') + '</select></div><div class="field"><label class="f">Type</label><select id="cxT"><option value="weight">Weighted</option><option value="bw">Bodyweight</option><option value="cardio">Cardio</option></select></div></div><button class="btn pri block" id="cxSave">Save exercise</button>');
  $('#sheetPanel').onclick = ev => { if (ev.target.id !== 'cxSave') return; const name = $('#cxName').value.trim(); if (!name) { toast('Enter a name.'); return; } const type = $('#cxT').value; S().customExercises.push({id: 'cx' + uid(), name, primary: [$('#cxP').value], secondary: $('#cxS').value ? [$('#cxS').value] : [], equipment: $('#cxE').value, type, met: type === 'cardio' ? 7 : 4.5, custom: true}); save(); closeSheet(); renderTrain($('#s-train')); toast('Custom exercise saved.'); };
}
function editRoutine(r){
  const s = S(); const R = r ? JSON.parse(JSON.stringify(r)) : {id: uid(), name: '', items: []};
  const draw = () => { $('#sheetPanel').innerHTML = '<div class="grab"></div><h2>' + (r ? 'Edit routine' : 'New routine') + '</h2><div class="field"><label class="f">Routine name</label><input id="rtName" value="' + esc(R.name) + '" placeholder="e.g. Push day"></div><div class="list">' + R.items.map((it, i) => '<div class="li"><div class="grow"><b>' + esc((findExercise(s, it.exId)||{}).name || '') + '</b></div><input type="number" data-rts="' + i + '" value="' + (it.sets || 3) + '" style="width:64px;text-align:center"><span class="xs muted">sets</span><button class="muted" data-rtdel="' + i + '">✕</button></div>').join('') + '</div><button class="btn block" id="rtAdd" style="margin:10px 0">+ Add exercise</button><button class="btn pri block" id="rtSave">Save routine</button>'; };
  openSheet(''); draw();
  const panel = $('#sheetPanel');
  panel.oninput = e => { if (e.target.id === 'rtName') R.name = e.target.value; if (e.target.dataset.rts != null) R.items[+e.target.dataset.rts].sets = +e.target.value || 3; };
  panel.onclick = e => { const t = e.target.closest('button'); if (!t) return; if (t.id === 'rtAdd') { const name = R.name; pickExerciseSheet(def => { R.items.push({exId: def.id, sets: 3}); openSheet(''); draw(); R.name = name; $('#rtName').value = name; }, 'Add to routine'); } else if (t.dataset.rtdel != null) { R.items.splice(+t.dataset.rtdel, 1); draw(); } else if (t.id === 'rtSave') { if (!R.name.trim()) { toast('Name your routine.'); return; } if (!R.items.length) { toast('Add at least one exercise.'); return; } if (r) s.routines = s.routines.map(x => x.id === R.id ? R : x); else s.routines.push(R); save(); closeSheet(); TRAIN_TAB = 'routines'; renderTrain($('#s-train')); } };
}
