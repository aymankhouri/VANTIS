
/* ===== Body science ===== */
let SCI_RANGE = 30;
function lineChart(series, opts){
  // series: [{pts:[{x,y}], color, label}], x in days
  opts = opts || {}; const W = 340, H = opts.h || 150, pl = 34, pr = 8, pt = 10, pb = 20;
  const all = series.flatMap(s => s.pts);
  if (!all.length) return '<div class="empty">Not enough data yet.</div>';
  let xs = all.map(p => p.x), ys = all.map(p => p.y);
  let minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  if (minX === maxX) { minX -= 1; maxX += 1; }
  const pad = (maxY - minY) * 0.15 || Math.max(1, Math.abs(maxY) * 0.05); minY -= pad; maxY += pad;
  const X = x => pl + (x - minX) / (maxX - minX) * (W - pl - pr), Y = y => pt + (1 - (y - minY) / (maxY - minY)) * (H - pt - pb);
  let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block">';
  for (let i = 0; i <= 3; i++) { const y = minY + (maxY - minY) * i / 3; g += '<line x1="' + pl + '" x2="' + (W-pr) + '" y1="' + Y(y) + '" y2="' + Y(y) + '" stroke="rgba(120,170,230,.1)"/><text x="' + (pl-5) + '" y="' + (Y(y)+3) + '" fill="#5b6a84" font-size="9" text-anchor="end">' + round(y, opts.d || 0) + '</text>'; }
  series.forEach(s => { if (!s.pts.length) return; const pts = s.pts.slice().sort((a,b) => a.x - b.x); const d = pts.map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' '); if (s.dash) {} g += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2.2" stroke-linejoin="round" ' + (s.dash ? 'stroke-dasharray="5 4"' : 'style="filter:drop-shadow(0 0 4px ' + s.color + ')"') + '/>'; pts.forEach(p => { g += '<circle cx="' + X(p.x) + '" cy="' + Y(p.y) + '" r="2.6" fill="' + s.color + '"/>'; }); });
  if (opts.xLabels) { g += '<text x="' + pl + '" y="' + (H-5) + '" fill="#5b6a84" font-size="9">' + opts.xLabels[0] + '</text><text x="' + (W-pr) + '" y="' + (H-5) + '" fill="#5b6a84" font-size="9" text-anchor="end">' + opts.xLabels[1] + '</text>'; }
  return g + '</svg>';
}
function mainLifts(s){ return [['Barbell bench press','Bench'],['Back squat','Squat'],['Deadlift','Deadlift'],['Overhead press','OHP']]; }
function liftSeries(s, name, sinceDay){
  const base = sinceDay ? daysBetween(sinceDay, dayKey()) : 0;
  const out = [];
  for (const w of s.workouts) { if (sinceDay && w.date < sinceDay) continue; for (const ex of w.exercises) { if (normName(ex.name) !== normName(name)) continue; const best = Math.max(0, ...ex.sets.filter(st => st.done !== false).map(st => e1rm(st.weight, st.reps))); if (best) out.push({x: daysBetween(sinceDay || w.date, w.date) , y: best, date: w.date}); } }
  return out.sort((a,b) => a.x - b.x);
}
function bestLift(s, name, before){ let b = 0; for (const w of s.workouts) { if (before && w.date >= before) continue; for (const ex of w.exercises) if (normName(ex.name) === normName(name)) for (const st of ex.sets) if (st.done !== false) b = Math.max(b, e1rm(st.weight, st.reps)); } return b; }
function projection(s, days){
  const p = s.profile; const c = currentStats(s); const t = targets(s);
  const tr = weightTrend(s);
  let rate = tr ? tr.perWeek : t.goalRate; // kg/week
  const goal = p.goal;
  // share of weight change that is lean mass depends on goal, training status and deficit (evidence-based approximations)
  let leanShare;
  if (rate < 0) leanShare = (goal === 'recomp') ? -0.3 : (p.experience === 'beginner' ? 0.1 : 0.2);
  else if (rate > 0) leanShare = p.experience === 'beginner' ? 0.5 : p.experience === 'intermediate' ? 0.35 : 0.25;
  else leanShare = 0;
  const weeks = days / 7;
  // diminishing returns on lean gain over long horizons
  const damp = days > 180 ? 0.85 : 1;
  let dW = rate * weeks;
  let dLean;
  if (rate < 0 && leanShare < 0) dLean = Math.min(0.15 * weeks * damp, 0.6); // recomposition: slow lean gain while losing fat
  else dLean = dW * leanShare * damp;
  if (rate > 0) { const cap = (p.experience === 'beginner' ? 0.25 : p.experience === 'intermediate' ? 0.12 : 0.06) * weeks * (p.sex === 'female' ? 0.6 : 1); dLean = Math.min(dLean, cap) ; }
  const lean0 = c.lean; const fat0 = c.fatMass;
  const w1 = c.weight + dW;
  let bf1 = null, lean1 = null;
  if (lean0 != null) { lean1 = lean0 + dLean; bf1 = clamp((1 - lean1 / w1) * 100, 3, 60); }
  return { days, dW, w1, dLean, lean1, bf1, rate, fromTrend: !!tr };
}
function renderScience(el){
  const s = S(); const p = s.profile; const c = currentStats(s); const t = targets(s);
  const since = addDays(dayKey(), -SCI_RANGE + 1);
  let h = '<div class="row between" style="margin:2px 2px 12px"><div><div class="h-eyebrow">Analytics</div><div class="big" style="font-size:19px;letter-spacing:.06em">BODY SCIENCE</div></div></div>';
  h += '<div class="seg" style="margin-bottom:12px">' + [[7,'Week'],[30,'Month'],[90,'3 months'],[365,'Year']].map(([k,l]) => '<button data-range="' + k + '" class="' + (SCI_RANGE===k?'on':'') + '">' + l + '</button>').join('') + '</div>';
  h += '<div class="grid2">' +
    stat('Weight', round(c.weight,1), 'kg', 'm') + stat('Body fat', c.bf != null ? round(c.bf,1) : null, '%', 'e') +
    stat('Lean mass', c.lean != null ? round(c.lean,1) : null, 'kg', 'e') + stat('Fat mass', c.fatMass != null ? round(c.fatMass,1) : null, 'kg', 'e') +
    stat('BMI', round(c.bmi,1), '', 'e') + stat('BMR', fmt(c.bmr), 'kcal', 'e', c.bmrMethod) +
    stat('TDEE', fmt(c.tdee), 'kcal', 'e', 'Maintenance') + stat('Target', fmt(t.kcal), 'kcal', 'e', GOALS[p.goal].label) + '</div>';
  h += '<details class="explain"><summary>What these mean</summary>BMR is the energy you burn at complete rest. TDEE adds daily movement and training. Lean mass is everything that is not fat, estimated from your body-fat estimate, so it is only as accurate as that estimate.</details>';
  // weight chart
  const wpts = s.measurements.filter(m => m.weight && m.date >= since).map(m => ({x: daysBetween(since, m.date), y: m.weight}));
  const trend = weightTrend(s);
  h += '<div class="sec"><h2>Weight trend</h2><span class="tag m">Measured</span></div><div class="card">' + lineChart([{pts: wpts, color: '#22d8ff'}], {d:1, xLabels:[fmtDate(since), 'Today']}) + '<p class="muted small" style="margin:6px 0 0">' + (trend ? 'Trend: <b style="color:var(--txt)">' + (trend.perWeek>0?'+':'') + round(trend.perWeek,2) + ' kg/week</b> from ' + trend.n + ' weigh-ins. Goal pace about ' + (t.goalRate>0?'+':'') + round(t.goalRate,2) + ' kg/week.' : 'Add at least 3 weigh-ins across a week to calculate your trend.') + '</p></div>';
  const bpts = s.measurements.filter(m => m.bf != null && m.date >= since).map(m => ({x: daysBetween(since, m.date), y: m.bf}));
  if (bpts.length) { h += '<div class="sec"><h2>Body fat</h2><span class="tag e">Estimated</span></div><div class="card">' + lineChart([{pts: bpts, color: '#8b6cff'}], {d:1, xLabels:[fmtDate(since), 'Today']}) + '</div>'; }
  // measurements chart
  const keys = [['waist','Waist','#ffb547'],['arm','Arm','#2ee6a6'],['chest','Chest','#ff7ab8']];
  const mseries = keys.map(([k,l,col]) => ({pts: s.measurements.filter(m => m.meas && m.meas[k] != null && m.date >= since).map(m => ({x: daysBetween(since, m.date), y: m.meas[k]})), color: col, label: l})).filter(x => x.pts.length);
  h += '<div class="sec"><h2>Tape measurements</h2><span class="tag m">Measured</span></div><div class="card">' + (mseries.length ? lineChart(mseries, {d:1, xLabels:[fmtDate(since), 'Today']}) + '<div class="legend">' + mseries.map(x => '<span><i style="background:' + x.color + '"></i>' + x.label + '</span>').join('') + '</div>' : '<div class="empty">No tape measurements in this period. <button class="link" data-logmeas="1" style="color:var(--cyan)">Log measurements</button></div>') + '</div>';
  // strength
  h += '<div class="sec"><h2>Strength · estimated 1RM</h2><span class="tag e">Estimated</span></div><div class="card">';
  const cols = ['#22d8ff','#8b6cff','#2ee6a6','#ffb547'];
  const ls = mainLifts(s).map(([n,l], i) => ({pts: liftSeries(s, n, since), color: cols[i], label: l, name: n})).filter(x => x.pts.length);
  h += ls.length ? lineChart(ls, {d:0, xLabels:[fmtDate(since), 'Today']}) + '<div class="legend">' + ls.map(x => '<span><i style="background:' + x.color + '"></i>' + x.label + '</span>').join('') + '</div>' : '<div class="empty">Log bench, squat, deadlift or overhead press to see strength progression.</div>';
  h += '<table class="t" style="margin-top:8px"><tr><th>Lift</th><th>e1RM</th><th>× bodyweight</th><th>vs start</th></tr>' + mainLifts(s).map(([n,l]) => { let b = bestLift(s, n); let base = p.lifts && p.lifts[{'Barbell bench press':'bench','Back squat':'squat','Deadlift':'deadlift','Overhead press':'ohp'}[n]]; if (!b && !base) return ''; const first = (() => { for (const w of s.workouts.slice().sort((a,b)=>a.ts-b.ts)) for (const ex of w.exercises) if (normName(ex.name) === normName(n)) { const v = Math.max(0, ...ex.sets.map(st => e1rm(st.weight, st.reps))); if (v) return v; } return 0; })(); const ref = base || first; return '<tr><td>' + l + '</td><td><b>' + (b ? round(b,1) + ' kg' : '–') + '</b></td><td>' + (b ? round(b / c.weight, 2) + '×' : '–') + '</td><td>' + (b && ref ? ((b-ref)>=0?'+':'') + round((b-ref)/ref*100) + '%' : '–') + '</td></tr>'; }).join('') + '</table>';
  h += '<details class="explain"><summary>What this means</summary>Estimated 1RM uses the Epley and Brzycki formulas averaged from your best set. It is an estimate, most accurate for sets of 10 reps or fewer. Strength-to-bodyweight compares lifts with your weight.</details></div>';
  // progressive overload: volume per week
  const weeks = []; for (let i = Math.min(11, Math.ceil(SCI_RANGE/7) - 1); i >= 0; i--) { const end = addDays(dayKey(), -7*i); const start = addDays(end, -6); weeks.push({x: -i, y: s.workouts.filter(w => w.date >= start && w.date <= end).reduce((a,w)=>a+workoutVolume(w),0)}); }
  h += '<div class="sec"><h2>Progressive overload</h2><span class="muted xs">weekly volume</span></div><div class="card">' + (s.workouts.length ? lineChart([{pts: weeks, color: '#2ee6a6'}], {xLabels:[weeks.length + ' weeks ago', 'This week']}) : '<div class="empty">Log workouts to track weekly volume.</div>') + '<details class="explain"><summary>What this means</summary>Total kg lifted (weight × reps) per week. Gradual increases over weeks usually mean you are progressing, but volume alone is not progress: effort and technique matter too.</details></div>';
  // volume per muscle
  h += '<div class="sec"><h2>Volume per muscle</h2><span class="muted xs">sets · last 7 days</span></div><div class="card">' + weeklyBalanceHtml(weeklySets(s)) + '</div>';
  // recovery readiness
  const ms = muscleState(s); const rd = readiness(ms);
  h += '<div class="sec"><h2>Recovery readiness</h2><span class="tag e">Estimated</span></div><div class="card"><div class="row"><div class="ring">' + ringSvg(rd/100, 100, rd >= 75 ? '#2ee6a6' : rd >= 50 ? '#ffb547' : '#ff4d6d') + '<div class="c"><b>' + rd + '%</b><small>ready</small></div></div><div style="flex:1">' + MUSCLE_IDS.filter(m => ms[m].lastTs).sort((a,b) => ms[b].fatigue - ms[a].fatigue).slice(0,5).map(m => '<div class="row between small"><span>' + MUSCLES[m].name + '</span><span class="muted">' + Math.round((1-ms[m].fatigue)*100) + '%</span></div>').join('') + (MUSCLE_IDS.some(m => ms[m].lastTs) ? '' : '<p class="muted small">No training logged yet, so every muscle is treated as recovered.</p>') + '</div></div><details class="explain"><summary>What this means</summary>Each hard set adds estimated fatigue to the muscles it trains, more when taken close to failure. Fatigue fades over time, slower for larger muscles. This is a model, not a measurement.</details></div>';
  // sleep vs performance
  h += '<div class="sec"><h2>Sleep and performance</h2></div><div class="card">' + sleepPerfHtml(s) + '</div>';
  // muscle development trends
  const dv = muscleDev(s);
  h += '<div class="sec"><h2>Muscle development</h2><span class="tag e">Relative index</span></div><div class="card">' + MUSCLE_IDS.filter(m => !['neck','serratus'].includes(m)).map(m => ({m, lv: muscleLevel(dv.sets[m]), d: dv.dev[m]})).sort((a,b) => b.d - a.d).slice(0, 8).map(x => '<div style="margin-bottom:7px"><div class="row between small"><span>' + MUSCLES[x.m].name + '</span><span class="muted">Lv ' + x.lv.level + ' · ' + round(dv.sets[x.m]) + ' effective sets</span></div><div class="bar"><i style="width:' + Math.round(x.d*100) + '%;background:linear-gradient(90deg,#5b7cff,#9d7bff)"></i></div></div>').join('') + '<details class="explain"><summary>What this means</summary>Levels reflect accumulated training for each muscle, with diminishing returns. They show training history, not measured muscle size.</details></div>';
  // projections
  h += '<div class="sec"><h2>Future physique</h2><span class="tag p">Projection</span></div><div class="card">';
  const projs = [30,90,180,365].map(d => projection(s, d));
  h += '<table class="t"><tr><th>In</th><th>Weight</th><th>Body fat</th><th>Lean mass</th></tr>' + projs.map(pj => '<tr><td>' + pj.days + ' days</td><td>' + round(pj.w1,1) + ' kg</td><td>' + (pj.bf1 != null ? round(pj.bf1,1) + '%' : '–') + '</td><td>' + (pj.lean1 != null ? round(pj.lean1,1) + ' kg' : '–') + '</td></tr>').join('') + '</table>';
  const pj = projs[2];
  h += '<div class="cmp" style="margin-top:10px"><div><div class="stage"><div class="viewport" style="height:230px">' + renderBody({view:'front', physique: physiqueFrom(s)}) + '</div></div><div class="lbl">Now</div></div><div><div class="stage"><div class="viewport" style="height:230px">' + renderBody({view:'front', physique: projectedPhysique(s, pj)}) + '</div></div><div class="lbl">180-day projection</div></div></div>';
  h += '<p class="muted small" style="margin:8px 0 0">Based on ' + (projs[0].fromTrend ? 'your current weight trend' : 'your goal pace') + ' (' + (pj.rate>0?'+':'') + round(pj.rate,2) + ' kg/week) and conservative lean-gain rates for your experience. Real results vary with adherence, genetics, sleep and training. These are hypothetical, not predictions.</p></div>';
  h += '<div class="row" style="margin-top:6px"><button class="btn block" data-logmeas="1">Log measurements</button><button class="btn block" id="logSleepBtn">Log sleep</button></div>';
  el.innerHTML = h;
  $$('#s-science .cmp .bodysvg').forEach(svg => paintBody(svg, 'development', {dev: dv.dev}));
}
function projectedPhysique(s, pj){ const ph = physiqueFrom(s); return Object.assign({}, ph, {weight: pj.w1, bf: pj.bf1 != null ? pj.bf1 : ph.bf, meas: {}}); }
function stat(k, v, u, tag, sub){ return '<div class="stat"><div class="k">' + k + ' <span class="tag ' + tag + '">' + (tag === 'm' ? 'Measured' : 'Estimated') + '</span></div><div class="v">' + (v == null ? '–' : v) + (u ? '<small>' + u + '</small>' : '') + '</div>' + (sub ? '<div class="muted xs">' + sub + '</div>' : '') + '</div>'; }
function sleepPerfHtml(s){
  const pairs = [];
  for (const sl of s.sleep) { const ws = s.workouts.filter(w => w.date === sl.date); if (!ws.length) continue; let best = 0; ws.forEach(w => w.exercises.forEach(ex => ex.sets.forEach(st => { if (st.done !== false) best = Math.max(best, e1rm(st.weight, st.reps)); }))); const vol = ws.reduce((a,w)=>a+workoutVolume(w),0); pairs.push({sleep: sl.hours, vol, best}); }
  if (pairs.length < 6) return '<p class="muted small">Log sleep and train on the same day at least 6 times to see how your sleep relates to performance. So far: ' + pairs.length + ' paired day' + (pairs.length === 1 ? '' : 's') + '.</p><button class="btn sm" id="logSleepBtn2" style="margin-top:6px">Log sleep</button>';
  const n = pairs.length, mx = pairs.reduce((a,p)=>a+p.sleep,0)/n, my = pairs.reduce((a,p)=>a+p.vol,0)/n;
  let num=0, dx=0, dy=0; pairs.forEach(p => { num += (p.sleep-mx)*(p.vol-my); dx += (p.sleep-mx)**2; dy += (p.vol-my)**2; });
  const r = dx && dy ? num / Math.sqrt(dx*dy) : 0;
  const lo = pairs.filter(p => p.sleep < 7), hi = pairs.filter(p => p.sleep >= 7);
  return lineChart([{pts: pairs.map(p => ({x: p.sleep, y: p.vol})), color: '#8b6cff'}], {xLabels:['Less sleep (h) →', 'More sleep']}) + '<p class="small" style="margin:6px 0 0">Correlation between sleep hours and session volume: <b>r = ' + round(r,2) + '</b> across ' + n + ' days. ' + (lo.length && hi.length ? 'Average volume: ' + fmt(lo.reduce((a,p)=>a+p.vol,0)/lo.length) + ' kg under 7 h vs ' + fmt(hi.reduce((a,p)=>a+p.vol,0)/hi.length) + ' kg at 7 h or more.' : '') + '</p><p class="muted xs">Correlation does not prove cause, and volume depends on the session planned.</p>';
}
$('#s-science').addEventListener('click', e => {
  const r = e.target.closest('[data-range]'); if (r) { SCI_RANGE = +r.dataset.range; renderScience($('#s-science')); return; }
  if (e.target.closest('[data-logmeas]')) { openMeasurementSheet(); return; }
  if (e.target.closest('#logSleepBtn') || e.target.closest('#logSleepBtn2')) { openSleepSheet(); return; }
});

/* measurements, sleep, photos */
function openMeasurementSheet(){
  const s = S(); const last = latestMeasurement(s) || {};
  const keys = [['waist','Waist'],['chest','Chest'],['arm','Arm'],['shoulder','Shoulders'],['thigh','Thigh'],['calf','Calf']];
  openSheet('<h2>Log measurements</h2><div class="field"><label class="f">Date</label><input type="date" id="msDate" value="' + dayKey() + '" max="' + dayKey() + '"></div><div class="grid2"><div class="field"><label class="f">Weight (kg)</label><input type="number" inputmode="decimal" id="msWeight" step="0.1" placeholder="' + (last.weight || '') + '"></div><div class="field"><label class="f">Body fat estimate (%)</label><input type="number" inputmode="decimal" id="msBf" step="0.1" placeholder="' + (last.bf ?? '') + '"></div>' + keys.map(([k,l]) => '<div class="field"><label class="f">' + l + ' (cm)</label><input type="number" inputmode="decimal" data-mm="' + k + '" step="0.1" placeholder="' + ((last.meas && last.meas[k]) || '') + '"></div>').join('') + '</div><button class="btn pri block" id="msSave">Save</button>' + (s.measurements.length > 1 ? '<div class="sec"><h2>History</h2></div><div class="list">' + s.measurements.slice().reverse().slice(0, 10).map(m => '<div class="li"><div class="grow"><b>' + fmtDate(m.date, {day:'numeric', month:'short', year:'numeric'}) + '</b><small>' + (m.weight ? m.weight + ' kg' : '') + (m.bf != null ? ' · ' + m.bf + '% bf' : '') + (m.meas ? Object.entries(m.meas).map(([k,v]) => ' · ' + k + ' ' + v).join('') : '') + '</small></div>' + (m.start ? '<span class="tag e">Start</span>' : '<button class="muted" data-delm="' + m.ts + '">✕</button>') + '</div>').join('') + '</div>' : ''));
  $('#sheetPanel').onclick = e => {
    if (e.target.id === 'msSave') { const w = $('#msWeight').value, bf = $('#msBf').value; const meas = {}; $$('[data-mm]').forEach(i => { if (i.value !== '') meas[i.dataset.mm] = +i.value; }); if (w === '' && bf === '' && !Object.keys(meas).length) { toast('Enter at least one value.'); return; } const date = $('#msDate').value || dayKey(); const prev = latestMeasurement(s) || {}; s.measurements.push({date, ts: Date.now(), weight: w !== '' ? +w : prev.weight, bf: bf !== '' ? +bf : (prev.bf ?? null), meas: Object.assign({}, prev.meas || {}, meas)}); addXP(s, 5, 'Measurements logged', 'meas:' + date + ':' + uid()); save(); closeSheet(); BODY.tlIndex = null; render(); toast('Measurements saved.'); }
    const d = e.target.closest('[data-delm]'); if (d) { s.measurements = s.measurements.filter(m => String(m.ts) !== d.dataset.delm); save(); closeSheet(); render(); }
  };
}
function openSleepSheet(){
  const s = S(); const today = s.sleep.find(x => x.date === dayKey());
  openSheet('<h2>Sleep and recovery</h2><div class="field"><label class="f">Hours slept</label><input type="number" inputmode="decimal" id="slH" step="0.25" value="' + (today ? today.hours : '') + '" placeholder="e.g. 7.5"></div><div class="field"><label class="f">Quality</label><div class="seg" id="slQ">' + [[1,'Poor'],[2,'Fair'],[3,'Good'],[4,'Great']].map(([v,l]) => '<button data-q="' + v + '" class="' + ((today ? today.quality : 3) === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div><button class="btn pri block" id="slSave">Save</button>' + (s.sleep.length ? '<div class="sec"><h2>Recent</h2></div><div class="list">' + s.sleep.slice().reverse().slice(0,7).map(x => '<div class="li"><div class="grow"><b>' + fmtDate(x.date, {weekday:'short', day:'numeric', month:'short'}) + '</b><small>' + x.hours + ' h · ' + ['','Poor','Fair','Good','Great'][x.quality || 3] + '</small></div></div>').join('') + '</div>' : ''));
  let q = today ? today.quality : 3;
  $('#sheetPanel').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.q) { q = +b.dataset.q; $$('#slQ button').forEach(x => x.classList.toggle('on', +x.dataset.q === q)); } if (b.id === 'slSave') { const h = +$('#slH').value; if (!(h > 0 && h <= 16)) { toast('Enter hours slept.'); return; } s.sleep = s.sleep.filter(x => x.date !== dayKey()); s.sleep.push({date: dayKey(), hours: h, quality: q}); save(); closeSheet(); render(); toast('Sleep logged.'); } };
}
async function openPhotoSheet(){
  const s = S();
  openSheet('<h2>Progress photos</h2><input type="file" accept="image/*" id="phFile"><div class="grid3" id="phGrid" style="margin-top:10px"></div><p class="muted xs">Photos are compressed and stored only on this phone' + (Vault.key ? ', encrypted' : '') + '.</p>');
  const draw = async () => { const g = $('#phGrid'); if (!g) return; g.innerHTML = ''; for (const p of s.photos.slice().reverse()) { const b = await Vault.getPhoto(p.id); if (b) g.innerHTML += '<div style="position:relative"><img class="photo" src="' + URL.createObjectURL(b) + '"><div class="xs muted" style="text-align:center">' + fmtDate(p.date) + '</div><button class="btn sm" data-delph="' + p.id + '" style="position:absolute;top:4px;right:4px;min-height:28px;padding:2px 8px">✕</button></div>'; } };
  draw();
  $('#sheetPanel').onchange = async e => { if (e.target.id !== 'phFile') return; for (const f of Array.from(e.target.files || [])) { try { const b = await compressImage(f); const id = uid(); await Vault.putPhoto(id, b); s.photos.push({id, date: dayKey(), ts: Date.now()}); } catch(err) { toast(err.message); } } save(); draw(); };
  $('#sheetPanel').onclick = async e => { const b = e.target.closest('[data-delph]'); if (!b) return; await Vault.delPhoto(b.dataset.delph); s.photos = s.photos.filter(p => p.id !== b.dataset.delph); save(); draw(); };
}
