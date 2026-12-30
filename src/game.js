
/* ===== Gamification, missions, briefing ===== */
function xpForLevel(l){ return Math.round(120 * Math.pow(l - 1, 1.5)); }
function levelInfo(s){ const xp = (s.xpLog || []).reduce((a, x) => a + x.xp, 0); let l = 1; while (xpForLevel(l + 1) <= xp && l < 200) l++; const cur = xpForLevel(l), next = xpForLevel(l + 1); return { xp, level: l, into: xp - cur, need: next - cur, progress: (xp - cur) / (next - cur) }; }
const RANKS = [[1,'Recruit'],[4,'Trainee'],[8,'Athlete'],[13,'Competitor'],[19,'Elite'],[26,'Vanguard'],[34,'Titan'],[45,'Legend']];
function rankName(l){ let r = RANKS[0][1]; RANKS.forEach(([n, name]) => { if (l >= n) r = name; }); return r; }
function addXP(s, xp, reason, ref, day){ if (!xp) return; s.xpLog.push({ts: Date.now(), date: day || dayKey(), xp: Math.round(xp), reason, ref}); }
function awardWorkoutXP(s, w){
  const sets = workoutSets(w);
  let xp = 40 + Math.min(sets, 25) * 4 + (w.prs ? w.prs.length * 25 : 0);
  // overtraining guard: very long sessions or excessive daily sets earn no extra XP
  const daySets = s.workouts.filter(x => x.date === w.date).reduce((a, x) => a + workoutSets(x), 0) + sets;
  let capped = false;
  if (sets > 30 || daySets > 40 || workoutMinutes(w) > 150) { xp = Math.min(xp, 60); capped = true; }
  addXP(s, xp, capped ? 'Workout (XP capped: very high volume)' : 'Workout completed', w.id, w.date);
  w.xpCapped = capped;
  return Math.round(xp);
}
/* daily missions: deterministic from date + state */
function dailyMissions(s, day){
  day = day || dayKey();
  const t = targets(s, day); const foods = dayFoods(s, day); const tot = sumFoods(foods);
  const ms = muscleState(s, day === dayKey() ? Date.now() : parseDay(day).getTime() + 22*3600000);
  const rd = readiness(ms);
  const planned = plannedToday(s, day);
  const trained = s.workouts.some(w => w.date === day);
  const list = [];
  if (planned.rest) list.push({id:'recover', title:'Recovery day: rest, walk or light mobility', done: !trained || s.workouts.filter(w => w.date === day).every(w => workoutSets(w) <= 8), xp: 20, go:'body'});
  else list.push({id:'train', title:'Complete today\'s session: ' + planned.name, done: trained, xp: 30, go:'train'});
  list.push({id:'protein', title:'Hit your protein target (' + t.protein + ' g)', done: tot.p >= t.protein * 0.95, xp: 20, go:'fuel'});
  list.push({id:'log', title:'Log your meals', done: foods.length >= 2, xp: 10, go:'fuel'});
  list.push({id:'water', title:'Drink ' + fmt(t.water) + ' ml water', done: (s.water[day] || 0) >= t.water, xp: 10, go:'fuel'});
  list.push({id:'sleep', title:'Log last night\'s sleep', done: s.sleep.some(x => x.date === day), xp: 10, go:'sleep'});
  if (rd < 50) list.push({id:'easy', title:'Readiness is low: keep today easy', done: !trained || s.workouts.filter(w => w.date === day).reduce((a,w)=>a+workoutSets(w),0) <= 10, xp: 15, go:'body'});
  return list;
}
function checkMissionsXP(){
  const s = S(); if (!s || !s.profile) return; const day = dayKey();
  dailyMissions(s, day).forEach(m => { const ref = 'mission:' + day + ':' + m.id; if (m.done && !s.xpLog.some(x => x.ref === ref)) { addXP(s, m.xp, 'Mission: ' + m.title, ref, day); } });
  // weekly challenge
  const wk = weekStart(day); const ch = weeklyChallenge(s, wk); const ref = 'challenge:' + wk; if (ch.done && !s.xpLog.some(x => x.ref === ref)) addXP(s, 80, 'Weekly challenge: ' + ch.title, ref, day);
  save();
}
function weekStart(day){ const d = parseDay(day); const wd = (d.getDay() + 6) % 7; return addDays(day, -wd); }
function weeklyChallenge(s, wk){
  const end = addDays(wk, 6);
  const sessions = s.workouts.filter(w => w.date >= wk && w.date <= end).length;
  const target = Math.max(2, s.profile.days || 3);
  const proteinDays = (() => { let n = 0; for (let i=0;i<7;i++){ const d = addDays(wk, i); const t = targets(s, d); if (sumFoods(dayFoods(s, d)).p >= t.protein * 0.95) n++; } return n; })();
  const weekNum = Math.floor(daysBetween('2026-01-05', wk) / 7);
  if (weekNum % 2 === 0) return {title: 'Train ' + target + ' times this week', progress: sessions, target, done: sessions >= target};
  return {title: 'Hit protein on 5 days this week', progress: proteinDays, target: 5, done: proteinDays >= 5};
}
/* planned training: uses split and days per week; rest days are part of the plan */
function plannedToday(s, day){
  day = day || dayKey();
  const p = s.profile; const tp = trainingProfile(p); const d = p.days || 3;
  const wd = (parseDay(day).getDay() + 6) % 7; // 0 = Monday
  const patterns = {1:[0], 2:[0,3], 3:[0,2,4], 4:[0,1,3,4], 5:[0,1,2,4,5], 6:[0,1,2,3,4,5], 7:[0,1,2,3,4,5,6]};
  const days = patterns[d] || patterns[3];
  const idx = days.indexOf(wd);
  if (idx < 0) return {rest: true, name: 'Rest day'};
  // rotate through split based on sessions completed in cycle
  const name = tp.days[idx % tp.days.length];
  return {rest: false, name};
}
function splitMuscles(name){
  const n = name.toLowerCase();
  if (n.startsWith('push')) return ['chest','front_delts','side_delts','triceps'];
  if (n.startsWith('pull')) return ['lats','upper_back','rear_delts','biceps','traps'];
  if (n.startsWith('legs') || n.startsWith('lower')) return ['quads','hamstrings','glutes','calves'];
  if (n.startsWith('upper')) return ['chest','lats','upper_back','side_delts','biceps','triceps'];
  return ['chest','lats','quads','hamstrings','side_delts'];
}
/* streak: consecutive days where you trained, logged food, or took a planned rest day */
function streakInfo(s){
  const active = new Set(); s.workouts.forEach(w => active.add(w.date)); s.foods.forEach(f => active.add(f.date)); s.measurements.forEach(m => active.add(m.date)); s.sleep.forEach(x => active.add(x.date));
  const start = s.profile.startDate || dayKey(new Date(s.createdAt));
  let streak = 0, day = dayKey();
  if (!active.has(day) && !plannedToday(s, day).rest) day = addDays(day, -1); // today still open
  while (day >= start) { if (active.has(day) || plannedToday(s, day).rest) streak++; else break; day = addDays(day, -1); }
  let best = 0, run = 0; for (let d = start; d <= dayKey(); d = addDays(d, 1)) { if (active.has(d) || plannedToday(s, d).rest) { run++; best = Math.max(best, run); } else run = 0; }
  return { streak, best };
}
const ACHIEVEMENTS = [
  {id:'first_workout', icon:'◆', name:'First session', desc:'Log your first workout', test: s => s.workouts.length >= 1},
  {id:'w10', icon:'◆', name:'10 sessions', desc:'Log 10 workouts', test: s => s.workouts.length >= 10},
  {id:'w50', icon:'◆', name:'50 sessions', desc:'Log 50 workouts', test: s => s.workouts.length >= 50},
  {id:'pr1', icon:'🏆', name:'Record breaker', desc:'Set a personal record', test: s => s.workouts.some(w => w.prs && w.prs.length)},
  {id:'pr10', icon:'🏆', name:'Relentless', desc:'Set 10 personal records', test: s => s.workouts.reduce((a,w)=>a+(w.prs?w.prs.length:0),0) >= 10},
  {id:'streak7', icon:'🔥', name:'7-day streak', desc:'Stay consistent for 7 days', test: s => streakInfo(s).best >= 7},
  {id:'streak30', icon:'🔥', name:'30-day streak', desc:'Stay consistent for 30 days', test: s => streakInfo(s).best >= 30},
  {id:'food7', icon:'◈', name:'Fuelled', desc:'Log food on 7 days', test: s => new Set(s.foods.map(f => f.date)).size >= 7},
  {id:'protein5', icon:'◈', name:'Protein week', desc:'Hit protein on 5 days in a week', test: s => { const wk = weekStart(dayKey()); let n = 0; for (let i=0;i<7;i++){ const d = addDays(wk, i); if (sumFoods(dayFoods(s, d)).p >= targets(s, d).protein*0.95) n++; } return n >= 5; }},
  {id:'sleep7', icon:'☾', name:'Well rested', desc:'Log sleep on 7 days', test: s => s.sleep.length >= 7},
  {id:'measure4', icon:'◎', name:'Tracked', desc:'Log measurements on 4 days', test: s => new Set(s.measurements.map(m => m.date)).size >= 4},
  {id:'balanced', icon:'⬡', name:'Balanced', desc:'Every major muscle gets 10+ sets in a week', test: s => { const ws = weeklySets(s); return ['chest','lats','quads','hamstrings','side_delts','biceps','triceps'].every(m => ws[m] >= 10); }},
  {id:'routine', icon:'▤', name:'Planner', desc:'Create a routine', test: s => s.routines.length >= 1},
  {id:'photo', icon:'▣', name:'Documented', desc:'Add a progress photo', test: s => s.photos.length >= 1},
  {id:'lv5', icon:'▲', name:'Level 5', desc:'Reach level 5', test: s => levelInfo(s).level >= 5},
];
function checkAchievements(){
  const s = S(); if (!s || !s.profile) return;
  checkMissionsXP();
  let unlocked = null;
  ACHIEVEMENTS.forEach(a => { if (!s.achievements[a.id] && a.test(s)) { s.achievements[a.id] = Date.now(); addXP(s, 50, 'Achievement: ' + a.name, 'ach:' + a.id); unlocked = unlocked || a; } });
  if (unlocked) { save(); toast('Achievement unlocked: ' + unlocked.name); }
}
function missionsCard(s){
  const ms = dailyMissions(s); const done = ms.filter(m => m.done).length;
  const ch = weeklyChallenge(s, weekStart(dayKey()));
  let h = '<div class="sec"><h2>Daily missions</h2><span class="muted small">' + done + ' / ' + ms.length + '</span></div><div class="card">' + ms.map(m => '<div class="mission' + (m.done ? ' done' : '') + '" data-mission="' + m.go + '"><span class="tick">✓</span><div style="flex:1"><b style="font-size:14px">' + esc(m.title) + '</b></div><span class="xs" style="color:var(--cyan2)">+' + m.xp + ' XP</span></div>').join('') + '</div>';
  h += '<div class="card"><div class="row between"><div><div class="h-eyebrow">Weekly challenge</div><b>' + esc(ch.title) + '</b></div><b class="big">' + ch.progress + '/' + ch.target + '</b></div><div class="bar g" style="margin-top:8px"><i style="width:' + clamp(ch.progress / ch.target * 100, 0, 100) + '%"></i></div></div>';
  return h;
}
function handleMission(g){ if (g === 'sleep') openSleepSheet(); else go(g); }

/* Morning briefing: deterministic */
function briefing(s){
  const day = dayKey(); const p = s.profile;
  const ms = muscleState(s); const rd = readiness(ms);
  const planned = plannedToday(s, day);
  const t = targets(s, day);
  const recovering = MUSCLE_IDS.filter(m => ms[m].fatigue >= 0.35).sort((a,b) => ms[b].fatigue - ms[a].fatigue);
  const fresh = MUSCLE_IDS.filter(m => ms[m].fatigue < 0.15);
  const lastSleep = s.sleep.slice().sort((a,b) => a.date < b.date ? -1 : 1).pop();
  const lines = [];
  // what to train
  let train;
  const trainedToday = s.workouts.some(w => w.date === day);
  if (trainedToday) train = 'Session logged today. Focus on food, water and sleep to recover.';
  else if (planned.rest) train = 'Planned rest day. Light walking or mobility is plenty; recovery is where growth happens.';
  else {
    const target = splitMuscles(planned.name);
    const tired = target.filter(m => ms[m].fatigue >= 0.45);
    if (rd < 45 || tired.length >= Math.ceil(target.length / 2)) {
      const alt = ['Push','Pull','Legs','Upper','Lower','Full body'].map(n => ({n, f: splitMuscles(n).reduce((a,m)=>a+ms[m].fatigue,0)/splitMuscles(n).length})).sort((a,b) => a.f - b.f)[0];
      train = planned.name + ' is planned, but those muscles are still recovering. Consider ' + alt.n.toLowerCase() + ' work or an easier session today.';
    } else train = 'Train ' + planned.name + ' today' + (tired.length ? ', keeping ' + tired.map(m => MUSCLES[m].name.toLowerCase()).join(' and ') + ' lighter.' : '. Your target muscles are ready.');
  }
  if (lastSleep && lastSleep.date === day && lastSleep.hours < 6) train += ' You logged only ' + lastSleep.hours + ' h sleep, so keep intensity moderate.';
  lines.push(['Today', train]);
  lines.push(['Recovery', recovering.length ? recovering.slice(0, 4).map(m => MUSCLES[m].name).join(', ') + ' still recovering. Readiness ' + rd + '%.' : 'All major muscles are recovered. Readiness ' + rd + '%.']);
  lines.push(['Nutrition', fmt(t.kcal) + ' kcal · ' + t.protein + ' g protein · ' + t.carbs + ' g carbs · ' + t.fat + ' g fat' + (t.adaptive ? '. ' + t.note : '')]);
  // progress
  const tr = weightTrend(s);
  const nW = s.workouts.length;
  let prog;
  if (tr) prog = 'Weight trend ' + (tr.perWeek > 0 ? '+' : '') + round(tr.perWeek, 2) + ' kg/week over ' + tr.n + ' weigh-ins. ' + nW + ' workouts logged in total.';
  else { const lm = latestMeasurement(s); prog = 'Log your weight a few times this week to unlock trend tracking.' + (lm ? ' Latest: ' + lm.weight + ' kg.' : ''); }
  const prs = s.workouts.filter(w => w.date >= addDays(day, -6)).reduce((a,w)=>a+(w.prs?w.prs.length:0),0);
  if (prs) prog += ' ' + prs + ' personal record' + (prs > 1 ? 's' : '') + ' this week.';
  lines.push(['Progress', prog]);
  // improve
  const improve = [];
  const ws = weeklySets(s);
  const low = ['chest','lats','quads','hamstrings','side_delts'].filter(m => ws[m] < 6);
  const yFoods = dayFoods(s, addDays(day, -1));
  if (yFoods.length && sumFoods(yFoods).p < t.protein * 0.85) improve.push('Protein was below target yesterday; plan a protein source in each meal.');
  if (s.sleep.length >= 3) { const avg = s.sleep.filter(x => x.date >= addDays(day, -7)).reduce((a,x)=>a+x.hours,0) / Math.max(1, s.sleep.filter(x => x.date >= addDays(day, -7)).length); if (avg < 7) improve.push('Average sleep is ' + round(avg,1) + ' h; aim for 7–9 h to support recovery.'); }
  if (low.length && nW >= 2) improve.push(low.map(m => MUSCLES[m].name).join(', ') + ' received under 6 sets this week.');
  const over = MUSCLE_IDS.filter(m => ws[m] > 22);
  if (over.length) improve.push(over.map(m => MUSCLES[m].name).join(', ') + ' volume is very high; more is not always better.');
  if (!improve.length) improve.push(nW ? 'Keep logging consistently so recommendations get more specific.' : 'Log your first workout to start personalising your plan.');
  lines.push(['Improve', improve[0]]);
  const actions = [];
  if (!trainedToday && !planned.rest) actions.push('Complete ' + planned.name.toLowerCase());
  if (!yFoods.length && !dayFoods(s, day).length) actions.push('Log your meals');
  actions.push('Hit ' + t.protein + ' g protein');
  if (!s.sleep.some(x => x.date === day)) actions.push('Log your sleep');
  lines.push(['Actions', actions.join(' · ')]);
  return { lines, rd, sessions: nW };
}
function briefCard(s){
  const b = briefing(s);
  const hour = new Date().getHours();
  return '<div class="card glow brief"><div class="row between"><div class="h-eyebrow">' + (hour < 12 ? 'Morning briefing' : 'Daily briefing') + '</div><span class="xs muted">' + (b.sessions >= 5 ? 'Personalised from ' + b.sessions + ' sessions' : 'Gets sharper as you log') + '</span></div>' + b.lines.map(([k,v]) => '<div style="margin-top:8px"><b class="xs" style="letter-spacing:.14em;color:var(--cyan);text-transform:uppercase">' + k + '</b><div class="small">' + esc(v) + '</div></div>').join('') + '</div>';
}

/* celebrations */
function xpFloat(xp){ const d = document.createElement('div'); d.className = 'xpfloat'; d.textContent = '+' + xp + ' XP'; document.body.appendChild(d); setTimeout(() => d.remove(), 1700); }
function celebrate(prs){
  const c = $('#celebrate'); c.classList.add('on');
  $('#celebrateBox').innerHTML = '<div class="h-eyebrow">New personal record</div><h1>LEVEL UP</h1>' + prs.map(p => '<div style="margin:6px 0"><b>' + esc(p.name) + '</b><div class="big" style="font-size:26px;color:var(--cyan2)">' + p.value + '</div><div class="muted small">' + p.type + ' · previous ' + p.prev + '</div></div>').join('') + '<button class="btn pri" id="celClose" style="margin-top:16px">Continue</button>';
  const cv = $('#celCanvas'); const ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#22d8ff','#8b6cff','#7df9ff','#ff4fd8','#ffffff'];
  const parts = Array.from({length: 120}, () => ({x: cv.width/2, y: cv.height*0.42, vx: (Math.random()-.5)*11, vy: -Math.random()*11 - 2, r: Math.random()*4+2, c: cols[Math.floor(Math.random()*cols.length)], a: 1}));
  let frames = 0;
  (function anim(){ if (!c.classList.contains('on') || frames++ > 200) { ctx.clearRect(0,0,cv.width,cv.height); return; } ctx.clearRect(0,0,cv.width,cv.height); parts.forEach(p => { p.vy += 0.22; p.x += p.vx; p.y += p.vy; p.a -= 0.006; ctx.globalAlpha = Math.max(0, p.a); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.r, p.r*1.6); }); requestAnimationFrame(anim); })();
  try { navigator.vibrate && navigator.vibrate([40,40,80]); } catch(e){}
  $('#celClose').onclick = () => c.classList.remove('on');
}
