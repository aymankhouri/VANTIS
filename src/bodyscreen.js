
/* ===== Live digital body screen ===== */
const BODY = { view: 'front', mode: 'recovery', zoom: 1, px: 0, py: 0, selected: null, tlIndex: null, compare: false, exHighlight: null, rot: 0 };
const VIEW_ORDER = ['front', 'side', 'back', 'side'];
function lerpColor(a, b, t){ const pa = a.match(/\w\w/g).map(x => parseInt(x,16)), pb = b.match(/\w\w/g).map(x => parseInt(x,16)); return '#' + pa.map((v,i) => Math.round(v + (pb[i]-v)*t).toString(16).padStart(2,'0')).join(''); }
function fatigueColor(f){ if (f < 0.15) return lerpColor('1f6f8f', '22d8ff', f/0.15*0.6); if (f < 0.4) return lerpColor('22b8d8', 'ffd166', (f-0.15)/0.25); if (f < 0.7) return lerpColor('ffd166', 'ff8a3c', (f-0.4)/0.3); return lerpColor('ff8a3c', 'ff3b5c', (f-0.7)/0.3); }
function devColor(d){ return lerpColor('1b2a42', '8b6cff', Math.pow(d, 0.8)); }
/* paint muscles of an svg according to mode.
   data: {ms: muscleState, activation:{m:'primary'|'secondary'}, dev:{m:0..1}} */
function paintBody(svg, mode, data, selected){
  if (!svg) return;
  svg.querySelectorAll('.mu').forEach(p => {
    const m = p.dataset.m; let fill = null, glow = false, op = 1;
    if (mode === 'activation' && data.activation) { const a = data.activation[m]; fill = a === 'primary' ? '#ff3b5c' : a === 'secondary' ? '#ffb547' : '#1b2a42'; glow = !!a; op = a ? 1 : .75; }
    else if (mode === 'development') { const d = (data.dev && data.dev[m]) || 0; fill = d > 0 ? lerpColor('24405f', '9d7bff', d) : '#1b2a42'; glow = d > 0.6; }
    else if (mode === 'pump') { const ms = data.ms && data.ms[m]; const pu = ms ? ms.pump : 0; fill = pu > 0.03 ? lerpColor('23364f', 'ff5fa8', Math.min(1, pu*1.3)) : '#1b2a42'; glow = pu > 0.15; }
    else { const ms = data.ms && data.ms[m]; fill = ms ? fatigueColor(ms.fatigue) : '#1f6f8f'; glow = ms && ms.fatigue >= 0.4; }
    p.style.fill = fill; p.style.opacity = op; p.classList.toggle('sel', selected === m);
    if (glow && selected !== m) p.style.filter = 'drop-shadow(0 0 4px ' + fill + ')'; else if (selected !== m) p.style.filter = '';
  });
}
function muscleDev(s, upToDay){
  // development index per muscle from accumulated effective sets over time, saturating (diminishing returns). Relative, not kg of muscle.
  const acc = {}; MUSCLE_IDS.forEach(m => acc[m] = 0);
  for (const w of s.workouts) { if (upToDay && w.date > upToDay) continue; for (const ex of w.exercises) { const def = findExercise(s, ex.exId) || findExerciseByName(s, ex.name); if (!def || def.type === 'cardio') continue; const n = ex.sets.filter(st => st.done !== false && !st.warmup).reduce((a, st) => a + setEffort(st), 0); def.primary.forEach(m => acc[m] += n); def.secondary.forEach(m => acc[m] += n * 0.5); } }
  const out = {}; MUSCLE_IDS.forEach(m => out[m] = 1 - Math.exp(-acc[m] / 220));
  return { dev: out, sets: acc };
}
function muscleLevel(sets){ // level from cumulative effective sets
  let lvl = 1, need = 12, rem = sets; while (rem >= need && lvl < 99) { rem -= need; lvl++; need = Math.round(12 * Math.pow(lvl, 1.35)); } return { level: lvl, progress: rem / need, into: rem, need };
}
function timelinePoints(s){
  const pts = s.measurements.slice().sort((a,b) => a.date < b.date ? -1 : 1).map(m => ({date: m.date, m}));
  return pts;
}
function bodyDataFor(s, day){
  const ts = day && day !== dayKey() ? parseDay(day).getTime() + 10*3600000 : Date.now();
  return { ms: muscleState(s, ts), dev: muscleDev(s, day).dev, activation: BODY.exHighlight };
}

function renderBodyScreen(el){
  const s = S(); const p = s.profile;
  const pts = timelinePoints(s);
  if (BODY.tlIndex == null || BODY.tlIndex >= pts.length) BODY.tlIndex = pts.length - 1;
  const cur = pts[BODY.tlIndex] || null;
  const day = cur ? cur.date : dayKey();
  const data = bodyDataFor(s, day);
  const phys = physiqueFrom(s, cur ? cur.m : null);
  const c = currentStats(s, day);
  const rd = readiness(data.ms);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  let h = '<div class="row between" style="margin:2px 2px 12px"><div><div class="h-eyebrow">' + greet + (p.name ? ', ' + esc(p.name) : '') + '</div><div class="big" style="font-size:19px;letter-spacing:.06em">LIVE DIGITAL TWIN</div></div><div style="text-align:right"><div class="big" style="font-size:20px;color:' + (rd >= 75 ? 'var(--good)' : rd >= 50 ? 'var(--warn)' : 'var(--bad)') + '">' + rd + '<small style="font-size:11px">%</small></div><div class="xs muted" style="letter-spacing:.12em">READINESS</div></div></div>';
  h += '<div class="sec" style="margin-top:4px"><h2>Body scan</h2><button class="link" id="cmpBtn">' + (BODY.compare ? 'Close compare' : 'Before / after') + '</button></div>';
  h += '<div class="seg" id="modeSeg" style="margin-bottom:10px">' + [['recovery','Recovery'],['pump','Pump'],['development','Development'],['activation','Exercise']].map(([k,l]) => '<button data-mode="' + k + '" class="' + (BODY.mode===k?'on':'') + '">' + l + '</button>').join('') + '</div>';
  if (BODY.mode === 'activation') {
    h += '<div class="field"><input id="exPick" placeholder="Search an exercise to see muscles worked…" value="' + esc(BODY.exName || '') + '" autocomplete="off"><div id="exPickList"></div></div>';
  }
  if (!BODY.compare) {
    h += '<div class="stage" id="stage"><div class="viewport" id="viewport">' + renderBody({view: BODY.view, physique: phys}) + '</div>' +
      '<div class="hud"><b>' + BODY.view.toUpperCase() + ' VIEW</b><small>' + fmtDate(day, {day:'numeric', month:'short', year:'numeric'}) + '</small></div>' +
      '<div class="hudr"><div class="xs muted">SCAN</div><div class="big" style="font-size:12px;color:var(--cyan2)">' + (cur && cur.m.weight ? round(cur.m.weight,1) + ' KG' : '') + '</div></div>' +
      '<div class="views">' + ['front','side','back'].map(v => '<button data-view="' + v + '" class="' + (BODY.view===v?'on':'') + '">' + v + '</button>').join('') + '</div><div class="zoomlbl" id="zoomlbl">' + Math.round(BODY.zoom*100) + '%</div></div>';
  } else {
    const first = pts[0], last = pts[pts.length-1];
    h += '<div class="cmp"><div><div class="stage"><div class="viewport">' + renderBody({view: BODY.view, physique: physiqueFrom(s, first && first.m)}) + '</div></div><div class="lbl">Before · ' + (first ? fmtDate(first.date) : '') + '</div></div><div><div class="stage"><div class="viewport">' + renderBody({view: BODY.view, physique: physiqueFrom(s, last && last.m)}) + '</div></div><div class="lbl">Now · ' + (last ? fmtDate(last.date) : '') + '</div></div></div>';
    if (first && last && first !== last) { const dw = (last.m.weight||0) - (first.m.weight||0); h += '<div class="card" style="margin-top:10px"><div class="grid3"><div class="stat"><div class="k">Weight <span class="tag m">Meas.</span></div><div class="v" style="font-size:17px">' + (dw>0?'+':'') + round(dw,1) + '<small>kg</small></div></div><div class="stat"><div class="k">Waist <span class="tag m">Meas.</span></div><div class="v" style="font-size:17px">' + deltaMeas(first.m, last.m, 'waist') + '</div></div><div class="stat"><div class="k">Arm <span class="tag m">Meas.</span></div><div class="v" style="font-size:17px">' + deltaMeas(first.m, last.m, 'arm') + '</div></div></div></div>'; }
    else h += '<p class="muted small">Log measurements on different days to compare your transformation.</p>';
  }
  h += legendFor(BODY.mode);
  if (pts.length > 1) h += '<div class="card" style="margin-top:10px"><div class="row between"><span class="small muted">Timeline</span><b class="small">' + fmtDate(day, {day:'numeric', month:'short', year:'numeric'}) + '</b></div><input type="range" id="tl" min="0" max="' + (pts.length-1) + '" value="' + BODY.tlIndex + '"><div class="row between xs muted"><span>' + fmtDate(pts[0].date) + '</span><span>' + fmtDate(pts[pts.length-1].date) + '</span></div></div>';
  h += '<p class="muted xs" style="margin:8px 2px">Drag sideways to rotate · pinch to zoom · tap a muscle to inspect. The twin is an illustrative model scaled gently from your measurements; it does not show your exact anatomy.</p>';
  h += '<div id="muscleInfo">' + (BODY.selected ? muscleInfoHtml(s, BODY.selected, data) : '') + '</div>';
  h += briefCard(s);
  h += missionsCard(s);
  el.innerHTML = h;
  paintAll(data);
  bindStage();
}
function deltaMeas(a, b, k){ const x = a.meas && a.meas[k], y = b.meas && b.meas[k]; if (x == null || y == null) return '–'; const d = y - x; return (d > 0 ? '+' : '') + round(d,1) + '<small>cm</small>'; }
function legendFor(mode){
  if (mode === 'recovery') return '<div class="legend"><span><i style="background:#22d8ff"></i>Recovered</span><span><i style="background:#ffd166"></i>Recovering</span><span><i style="background:#ff8a3c"></i>Fatigued</span><span><i style="background:#ff3b5c"></i>Heavily fatigued</span></div>';
  if (mode === 'pump') return '<div class="legend"><span><i style="background:#ff5fa8"></i>Temporary pump (fades within hours)</span><span><i style="background:#1b2a42"></i>No recent stimulus</span></div>';
  if (mode === 'development') return '<div class="legend"><span><i style="background:#24405f"></i>Less trained</span><span><i style="background:#9d7bff"></i>High accumulated training</span><span>Relative index, not muscle size</span></div>';
  return '<div class="legend"><span><i style="background:#ff3b5c"></i>Primary</span><span><i style="background:#ffb547"></i>Secondary</span></div>';
}
function paintAll(data){
  const mode = BODY.mode === 'activation' && !BODY.exHighlight ? 'recovery' : BODY.mode;
  $$('.bodysvg').forEach(svg => paintBody(svg, BODY.compare ? 'development' : mode, data, BODY.selected));
  const svg = $('#viewport .bodysvg'); if (svg) svg.style.transform = 'translate(' + BODY.px + 'px,' + BODY.py + 'px) scale(' + BODY.zoom + ')';
}
function muscleInfoHtml(s, m, data){
  const ms = data.ms[m]; const dv = muscleDev(s); const lv = muscleLevel(dv.sets[m]);
  const ws = weeklySets(s)[m];
  const hrs = ms.lastTs ? (Date.now() - ms.lastTs)/3600000 : null;
  const recH = RECOVERY_HOURS[m] || 48;
  const left = hrs == null ? null : Math.max(0, recH - hrs);
  return '<div class="card glow" style="margin-top:10px"><div class="row between"><h3>' + MUSCLES[m].name + '</h3><button class="btn sm" data-closesel="1">Close</button></div>' +
    '<div class="grid3" style="margin-top:8px"><div class="stat"><div class="k">Recovery <span class="tag e">Est.</span></div><div class="v" style="font-size:16px">' + Math.round((1-ms.fatigue)*100) + '<small>%</small></div><div class="muted xs">' + recoveryLabel(ms.fatigue) + '</div></div>' +
    '<div class="stat"><div class="k">Level <span class="tag e">Est.</span></div><div class="v" style="font-size:16px">' + lv.level + '</div><div class="lvlbar"><i style="width:' + Math.round(lv.progress*100) + '%"></i></div></div>' +
    '<div class="stat"><div class="k">Sets · 7 days</div><div class="v" style="font-size:16px">' + round(ws,1) + '</div><div class="muted xs">target 10–20</div></div></div>' +
    '<p class="muted small" style="margin:8px 0 0">' + (hrs == null ? 'Not trained yet in your log.' : 'Last trained ' + (hrs < 1 ? 'under an hour ago' : hrs < 48 ? Math.round(hrs) + ' hours ago' : Math.round(hrs/24) + ' days ago') + '. ' + (left > 1 ? 'Estimated about ' + Math.round(left) + ' h until fully recovered.' : 'Estimated fully recovered.')) + (ms.pump > 0.05 ? ' Currently showing a temporary pump.' : '') + '</p></div>';
}

/* stage gestures: drag rotate, pinch zoom, pan, tap muscle */
function bindStage(){
  const stage = $('#stage'); if (!stage) return;
  const pointers = new Map(); let startX = 0, startY = 0, moved = false, pinchD = 0, pinchZ = 1, lastTap = 0, downTarget = null, startPx = 0, startPy = 0, dragDx = 0;
  stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pointers.set(e.pointerId, {x: e.clientX, y: e.clientY}); if (pointers.size === 1) { startX = e.clientX; startY = e.clientY; startPx = BODY.px; startPy = BODY.py; moved = false; downTarget = e.target; dragDx = 0; } if (pointers.size === 2) { const [a,b] = [...pointers.values()]; pinchD = Math.hypot(a.x-b.x, a.y-b.y); pinchZ = BODY.zoom; } });
  stage.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return; pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
    const svg = $('#viewport .bodysvg');
    if (pointers.size === 2) { const [a,b] = [...pointers.values()]; const d = Math.hypot(a.x-b.x, a.y-b.y); BODY.zoom = clamp(pinchZ * d / (pinchD || d), 1, 3.5); moved = true; if (svg) svg.style.transform = 'translate(' + BODY.px + 'px,' + BODY.py + 'px) scale(' + BODY.zoom + ')'; $('#zoomlbl').textContent = Math.round(BODY.zoom*100) + '%'; return; }
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
    if (!moved) return;
    if (BODY.zoom > 1.05) { BODY.px = startPx + dx; BODY.py = startPy + dy; if (svg) svg.style.transform = 'translate(' + BODY.px + 'px,' + BODY.py + 'px) scale(' + BODY.zoom + ')'; }
    else { dragDx = dx; if (svg) { svg.style.transition = 'none'; svg.style.transform = 'rotateY(' + clamp(dx/3, -70, 70) + 'deg)'; } }
  });
  const up = e => {
    if (!pointers.has(e.pointerId)) return; pointers.delete(e.pointerId);
    const svg = $('#viewport .bodysvg');
    if (!moved) {
      const now = Date.now();
      if (now - lastTap < 300) { BODY.zoom = BODY.zoom > 1.05 ? 1 : 2.2; BODY.px = 0; BODY.py = 0; paintAll(bodyDataFor(S(), null)); $('#zoomlbl').textContent = Math.round(BODY.zoom*100) + '%'; lastTap = 0; return; }
      lastTap = now;
      const mu = downTarget && downTarget.closest ? downTarget.closest('.mu') : null;
      if (mu) { BODY.selected = mu.dataset.m; haptic(); const data = bodyDataFor(S(), timelineDay()); paintAll(data); $('#muscleInfo').innerHTML = muscleInfoHtml(S(), BODY.selected, data); }
      return;
    }
    if (BODY.zoom <= 1.05 && Math.abs(dragDx) > 45) {
      const order = ['front','side','back']; let i = order.indexOf(BODY.view);
      // side view appears between front and back; simple cycle
      i = dragDx < 0 ? (i + 1) % 3 : (i + 2) % 3; BODY.view = order[i]; haptic();
      if (svg) { svg.style.transition = ''; }
      rerenderStage(); return;
    }
    if (svg) { svg.style.transition = 'transform .35s ease'; svg.style.transform = 'translate(' + BODY.px + 'px,' + BODY.py + 'px) scale(' + BODY.zoom + ')'; }
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', e => { e.preventDefault(); BODY.zoom = clamp(BODY.zoom * (e.deltaY < 0 ? 1.1 : 0.9), 1, 3.5); if (BODY.zoom === 1) { BODY.px = 0; BODY.py = 0; } paintAll(bodyDataFor(S(), timelineDay())); $('#zoomlbl').textContent = Math.round(BODY.zoom*100) + '%'; }, {passive:false});
}
function timelineDay(){ const pts = timelinePoints(S()); const cur = pts[BODY.tlIndex]; return cur ? cur.date : dayKey(); }
function rerenderStage(){ renderBodyScreen($('#s-body')); }

$('#s-body').addEventListener('click', e => {
  const m = e.target.closest('[data-mode]'); if (m) { BODY.mode = m.dataset.mode; renderBodyScreen($('#s-body')); return; }
  const v = e.target.closest('[data-view]'); if (v) { BODY.view = v.dataset.view; BODY.px = 0; BODY.py = 0; renderBodyScreen($('#s-body')); return; }
  if (e.target.closest('#cmpBtn')) { BODY.compare = !BODY.compare; renderBodyScreen($('#s-body')); return; }
  if (e.target.closest('[data-closesel]')) { BODY.selected = null; renderBodyScreen($('#s-body')); return; }
  const pk = e.target.closest('[data-pickex]'); if (pk) { const def = findExercise(S(), pk.dataset.pickex); if (def) { BODY.exHighlight = {}; def.primary.forEach(x => BODY.exHighlight[x] = 'primary'); def.secondary.forEach(x => BODY.exHighlight[x] = 'secondary'); BODY.exName = def.name; renderBodyScreen($('#s-body')); } return; }
  const mb = e.target.closest('[data-mission]'); if (mb) { handleMission(mb.dataset.mission); return; }
});
$('#s-body').addEventListener('input', e => {
  if (e.target.id === 'tl') { BODY.tlIndex = +e.target.value; renderBodyScreen($('#s-body')); }
  if (e.target.id === 'exPick') { const q = e.target.value; const list = $('#exPickList'); if (!q) { list.innerHTML = ''; return; } const res = allExercises(S()).filter(x => normName(x.name).includes(normName(q))).slice(0, 6); list.innerHTML = '<div class="chips" style="margin-top:8px">' + res.map(x => '<button class="chip" data-pickex="' + x.id + '">' + esc(x.name) + '</button>').join('') + '</div>'; }
});
