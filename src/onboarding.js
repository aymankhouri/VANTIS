
/* ===== Onboarding assessment ===== */
const OB_STEPS = ['welcome','basics','body','fat','measure','experience','shape','goal','activity','sleep','diet','injuries','training','photos','security','result'];
let OB = null, obIdx = 0;
function startOnboarding(existing){
  OB = { age:'', sex:'', height:'', weight:'', bf:null, meas:{}, experience:'', lifts:{}, shape:'', fatDist:'', goal:'', physiqueGoal:'', activity:'', occupation:'', steps:'', sleepHours:7, sleepQuality:'', diet:'', injuries:[], days:4, equipment:[], photos:[] , name:''};
  obIdx = 0;
  $('#nav').style.display = 'none'; $('#topbar').style.display = 'none';
  $$('.screen').forEach(x => x.classList.remove('on'));
  $('#s-ob').classList.add('on');
  renderOb();
}
function bfSilhouette(bf, female){
  // simple stylised reference silhouette whose waist widens with body fat
  const w = 10 + bf * 0.55; const hip = 13 + bf * 0.35 + (female ? 3 : 0); const arm = 4 + bf * 0.08;
  return '<svg viewBox="0 0 60 100"><g fill="#5f7ea8" opacity=".95"><circle cx="30" cy="10" r="7"/><path d="M' + (30-16) + ' 22 Q30 18 ' + (46) + ' 22 L' + (30+14+arm) + ' 52 L' + (30+10+arm) + ' 53 L' + (30+w) + ' 36 L' + (30+w) + ' 56 Q' + (30+hip) + ' 62 ' + (30+hip-1) + ' 70 L' + (30+hip-3) + ' 96 L' + (33) + ' 96 L31 70 L29 70 L27 96 L' + (30-hip+3) + ' 96 L' + (30-hip+1) + ' 70 Q' + (30-hip) + ' 62 ' + (30-w) + ' 56 L' + (30-w) + ' 36 L' + (30-10-arm) + ' 53 L' + (30-14-arm) + ' 52 Z"/></g></svg>';
}
function obProgress(){ return '<div class="prog">' + OB_STEPS.slice(1, -1).map((_, i) => '<i class="' + (i < obIdx ? 'on' : '') + '"></i>').join('') + '</div>'; }
function optBtn(key, val, title, sub, ic){ return '<button class="opt' + (OB[key] === val ? ' on' : '') + '" data-ob="' + key + '" data-v="' + val + '">' + (ic ? '<span class="ic">' + ic + '</span>' : '') + '<span><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>'; }
function numField(key, label, unit, val, ph, path){ return '<div class="field"><label class="f">' + label + '</label><div class="unit"><input type="number" inputmode="decimal" step="any" data-obf="' + (path || key) + '" value="' + esc(val) + '" placeholder="' + (ph || '') + '"><span>' + unit + '</span></div></div>'; }
function renderOb(msg){
  const st = OB_STEPS[obIdx]; const el = $('#s-ob'); const female = OB.sex === 'female';
  let h = '<div class="ob">';
  const foot = (nextLabel, canSkip) => '</div><div class="foot"><div class="inner">' + (obIdx > 0 ? '<button class="btn" data-obnav="-1">Back</button>' : '') + (canSkip ? '<button class="btn ghost" data-obnav="skip">Skip</button>' : '') + '<button class="btn pri block" data-obnav="1">' + (nextLabel || 'Continue') + '</button></div></div>';
  if (st === 'welcome') {
    h += '<div style="text-align:center;padding-top:8vh"><img src="icon-192.png" style="width:104px;height:104px;border-radius:26px;box-shadow:0 0 50px rgba(34,216,255,.45)"><div class="big" style="letter-spacing:.34em;font-size:26px;margin-top:18px">VANTIS</div><div class="h-eyebrow" style="margin-top:6px">Your digital twin</div><p class="muted" style="margin:22px auto 0;max-width:320px">A short body assessment builds your starting physique, calorie and nutrition targets, and training profile. It takes about three minutes. Everything stays on this phone.</p></div>';
    h += foot('Begin assessment');
  } else if (st === 'basics') {
    h += obProgress() + '<div class="h-eyebrow">Step 1 · About you</div><h1>Who is the twin?</h1><p class="muted small">Used for energy calculations and reference ranges.</p>' +
      '<div class="field"><label class="f">Name (optional)</label><input data-obf="name" value="' + esc(OB.name) + '" placeholder="Your name"></div>' +
      numField('age', 'Age', 'years', OB.age, 'e.g. 27') +
      '<div class="field"><label class="f">Sex (for metabolic formulas)</label><div class="seg"><button data-ob="sex" data-v="male" class="' + (OB.sex==='male'?'on':'') + '">Male</button><button data-ob="sex" data-v="female" class="' + (OB.sex==='female'?'on':'') + '">Female</button></div></div>';
    h += foot();
  } else if (st === 'body') {
    h += obProgress() + '<div class="h-eyebrow">Step 2 · Size</div><h1>Height and weight</h1>' + numField('height', 'Height', 'cm', OB.height, 'e.g. 178') + numField('weight', 'Weight', 'kg', OB.weight, 'e.g. 80');
    if (OB.height && OB.weight) h += '<div class="stat"><div class="k">BMI <span class="tag e">Estimated</span></div><div class="v">' + round(bmi(+OB.weight, +OB.height), 1) + '</div><div class="muted xs">BMI cannot separate muscle from fat, which is why the next step asks about body fat.</div></div>';
    h += foot();
  } else if (st === 'fat') {
    const opts = female ? [14,18,22,26,30,35,40,45] : [6,10,14,18,22,26,30,35];
    h += obProgress() + '<div class="h-eyebrow">Step 3 · Body fat</div><h1>Estimate your body fat</h1><p class="muted small">Pick the silhouette closest to you. Visual estimates are approximate, usually within a few percent. You can refine it later.</p><div class="bfgrid">' +
      opts.map(b => '<button class="bfopt' + (OB.bf === b ? ' on' : '') + '" data-ob="bf" data-v="' + b + '">' + bfSilhouette(b, female) + '<b>' + b + '%</b><small>' + bfLabel(b, female) + '</small></button>').join('') + '</div>';
    h += foot(null, true);
  } else if (st === 'measure') {
    h += obProgress() + '<div class="h-eyebrow">Step 4 · Optional</div><h1>Tape measurements</h1><p class="muted small">These personalise your twin\'s proportions. Skip any you don\'t have.</p><div class="grid2">' +
      [['waist','Waist'],['chest','Chest'],['arm','Arm (flexed)'],['shoulder','Shoulders'],['thigh','Thigh'],['calf','Calf']].map(([k,l]) => numField(k, l, 'cm', OB.meas[k] || '', '', 'meas.' + k)).join('') + '</div>';
    h += foot(null, true);
  } else if (st === 'experience') {
    h += obProgress() + '<div class="h-eyebrow">Step 5 · Training</div><h1>Your experience</h1>' +
      optBtn('experience','beginner','Beginner','Less than 1 year of consistent lifting','I') + optBtn('experience','intermediate','Intermediate','1–3 years of consistent training','II') + optBtn('experience','advanced','Advanced','More than 3 years of structured training','III') +
      '<p class="muted small" style="margin-top:12px">Current best working sets (optional), used as strength baselines.</p><div class="grid2">' + [['bench','Bench press'],['squat','Squat'],['deadlift','Deadlift'],['ohp','Overhead press']].map(([k,l]) => numField(k, l, 'kg', OB.lifts[k] || '', '', 'lifts.' + k)).join('') + '</div>';
    h += foot();
  } else if (st === 'shape') {
    h += obProgress() + '<div class="h-eyebrow">Step 6 · Build</div><h1>Body shape</h1>' +
      optBtn('shape','slim','Slim','Narrow frame, lighter build') + optBtn('shape','average','Average','Balanced proportions') + optBtn('shape','athletic','Athletic','Visible muscle, moderate frame') + optBtn('shape','muscular','Muscular','Broad and heavily muscled') + optBtn('shape','heavy','Heavier','Carrying more body fat') +
      '<p class="muted small" style="margin-top:12px">Where do you tend to store fat?</p><div class="chips">' + [['midsection','Around the middle'],['hips','Hips and thighs'],['even','Evenly'],['upper','Chest and upper body']].map(([v,l]) => '<button class="chip' + (OB.fatDist===v?' on':'') + '" data-ob="fatDist" data-v="' + v + '">' + l + '</button>').join('') + '</div>';
    h += foot();
  } else if (st === 'goal') {
    h += obProgress() + '<div class="h-eyebrow">Step 7 · Direction</div><h1>Your goal</h1>' +
      optBtn('goal','lose','Lose fat','Calorie deficit, keep muscle') + optBtn('goal','recomp','Recomposition','Lose fat and build muscle slowly') + optBtn('goal','muscle','Build muscle','Small surplus, progressive training') + optBtn('goal','strength','Build strength','Get stronger on the main lifts') + optBtn('goal','maintain','Maintain','Hold weight, improve fitness') +
      '<p class="muted small" style="margin-top:12px">Desired physique</p><div class="chips">' + [['lean','Lean and defined'],['athletic','Athletic'],['muscular','Muscular'],['powerful','Powerful and strong'],['toned','Toned']].map(([v,l]) => '<button class="chip' + (OB.physiqueGoal===v?' on':'') + '" data-ob="physiqueGoal" data-v="' + v + '">' + l + '</button>').join('') + '</div>';
    h += foot();
  } else if (st === 'activity') {
    h += obProgress() + '<div class="h-eyebrow">Step 8 · Lifestyle</div><h1>Daily activity</h1>' + Object.keys(ACTIVITY).map(k => optBtn('activity', k, ACTIVITY[k].label, {sedentary:'Desk-based, little walking', light:'Some walking, light exercise', moderate:'On your feet often or regular exercise', very:'Physical job or hard training most days', extra:'Very physical job plus hard training'}[k])).join('') +
      '<div class="grid2" style="margin-top:10px"><div class="field"><label class="f">Occupation</label><select data-obf="occupation"><option value="">Choose…</option>' + [['desk','Desk / seated'],['mixed','Mixed'],['standing','Mostly standing'],['physical','Physical labour']].map(([v,l]) => '<option value="' + v + '"' + (OB.occupation===v?' selected':'') + '>' + l + '</option>').join('') + '</select></div>' + numField('steps', 'Average daily steps', 'steps', OB.steps, 'e.g. 8000') + '</div>';
    h += foot();
  } else if (st === 'sleep') {
    h += obProgress() + '<div class="h-eyebrow">Step 9 · Recovery</div><h1>Sleep and recovery</h1><div class="field"><label class="f">Typical sleep: <b class="big" style="color:var(--cyan)">' + OB.sleepHours + ' h</b></label><input type="range" min="4" max="11" step="0.5" data-obf="sleepHours" value="' + OB.sleepHours + '"></div>' +
      optBtn('sleepQuality','poor','Poor','Often tired, restless sleep') + optBtn('sleepQuality','fair','Fair','Up and down') + optBtn('sleepQuality','good','Good','Usually rested') + optBtn('sleepQuality','excellent','Excellent','Consistently refreshed');
    h += foot();
  } else if (st === 'diet') {
    h += obProgress() + '<div class="h-eyebrow">Step 10 · Nutrition</div><h1>Dietary preference</h1>' + [['omnivore','Omnivore','Eats everything'],['pescatarian','Pescatarian','Fish, no meat'],['vegetarian','Vegetarian','No meat or fish'],['vegan','Vegan','No animal products'],['halal','Halal','Halal meat only']].map(([v,t,s]) => optBtn('diet', v, t, s)).join('');
    h += foot();
  } else if (st === 'injuries') {
    h += obProgress() + '<div class="h-eyebrow">Step 11 · Limitations</div><h1>Injuries or limitations</h1><p class="muted small">Select any areas that need care. Your plan will flag exercises that load them.</p><div class="chips">' + [['none','None'],['shoulder','Shoulder'],['lower_back','Lower back'],['knee','Knee'],['elbow','Elbow'],['wrist','Wrist'],['hip','Hip'],['ankle','Ankle'],['neck','Neck']].map(([v,l]) => '<button class="chip' + (OB.injuries.includes(v)?' on':'') + '" data-inj="' + v + '">' + l + '</button>').join('') + '</div>';
    h += foot();
  } else if (st === 'training') {
    h += obProgress() + '<div class="h-eyebrow">Step 12 · Schedule</div><h1>Training setup</h1><div class="field"><label class="f">Days per week you can train</label><div class="seg">' + [1,2,3,4,5,6,7].map(d => '<button data-ob="days" data-v="' + d + '" class="' + (OB.days===d?'on':'') + '">' + d + '</button>').join('') + '</div></div>' +
      '<div class="field"><label class="f">Equipment you have access to</label><div class="chips">' + [['gym','Full gym'],['barbell','Barbell'],['dumbbell','Dumbbells'],['kettlebell','Kettlebells'],['band','Bands'],['machine','Machines'],['bodyweight','Bodyweight only']].map(([v,l]) => '<button class="chip' + (OB.equipment.includes(v)?' on':'') + '" data-eq="' + v + '">' + l + '</button>').join('') + '</div></div>';
    h += foot();
  } else if (st === 'photos') {
    h += obProgress() + '<div class="h-eyebrow">Step 13 · Optional</div><h1>Progress photos</h1><p class="muted small">Add front, side or back photos as a starting point. They are compressed and stored only on this phone.</p><input type="file" accept="image/*" id="obPhoto" multiple><div class="grid3" id="obPhotoPrev" style="margin-top:10px"></div>';
    h += foot(null, true);
  } else if (st === 'security') {
    h += obProgress() + '<div class="h-eyebrow">Step 14 · Privacy</div><h1>Protect your data</h1><p class="muted small">Set a 6-digit passcode to encrypt everything stored on this phone. You can also do this later in Settings.</p>' +
      '<button class="opt" id="obSetPin"><span class="ic">🔒</span><span><b>' + (Vault.meta && Vault.meta.locked ? 'Passcode set ✓' : 'Set a passcode') + '</b><small>PBKDF2 + AES-256 encryption</small></span></button>' +
      '<button class="opt" id="obNoPin"><span class="ic">→</span><span><b>Continue without a passcode</b><small>Data stays on this phone, unencrypted</small></span></button>';
    h += foot('See my results');
  } else if (st === 'result') {
    const prof = obProfile(); const tmp = emptyState(); tmp.profile = prof; tmp.measurements = [{date: dayKey(), ts: Date.now(), weight: prof.weight, bf: prof.bf, meas: prof.meas}];
    const c = currentStats(tmp), t = targets(tmp); const split = trainingProfile(prof);
    h += '<div class="h-eyebrow">Assessment complete</div><h1>Your starting profile</h1><p class="muted small">Estimates from your answers. They sharpen as you log real data.</p>' +
      '<div class="card glow" style="display:flex;gap:6px;align-items:center"><div style="width:46%">' + renderBody({view:'front', physique: physiqueFrom(tmp)}) + '</div><div style="flex:1"><div class="stat" style="margin-bottom:8px"><div class="k">Lean mass <span class="tag e">Est.</span></div><div class="v">' + (c.lean != null ? round(c.lean,1) : '–') + '<small>kg</small></div></div><div class="stat"><div class="k">Body fat <span class="tag e">Est.</span></div><div class="v">' + (c.bf != null ? c.bf : '–') + '<small>%</small></div></div></div></div>' +
      '<div class="grid2"><div class="stat"><div class="k">BMR <span class="tag e">Est.</span></div><div class="v">' + fmt(c.bmr) + '<small>kcal</small></div><div class="muted xs">' + c.bmrMethod + '</div></div><div class="stat"><div class="k">Maintenance <span class="tag e">Est.</span></div><div class="v">' + fmt(c.tdee) + '<small>kcal</small></div><div class="muted xs">TDEE</div></div><div class="stat"><div class="k">Daily target <span class="tag e">Est.</span></div><div class="v">' + fmt(t.kcal) + '<small>kcal</small></div><div class="muted xs">' + GOALS[prof.goal].label + '</div></div><div class="stat"><div class="k">Protein <span class="tag e">Est.</span></div><div class="v">' + t.protein + '<small>g</small></div></div></div>' +
      '<div class="card" style="margin-top:12px"><h3>Training profile</h3><b style="color:var(--cyan)">' + split.name + '</b><p class="muted small" style="margin:4px 0 0">' + split.desc + '</p></div>' +
      '<p class="muted xs">VANTIS estimates body composition from your inputs; it cannot measure your exact anatomy. For medical concerns, speak to a GP.</p>';
    h += foot('Enter VANTIS');
  }
  if (msg) h = h.replace('<div class="ob">', '<div class="ob"><div class="card" style="border-color:var(--bad)">' + esc(msg) + '</div>');
  el.innerHTML = h;
  if (st === 'photos') showObPhotos();
  window.scrollTo(0, 0);
}
function bfLabel(b, f){ if (f) return b <= 16 ? 'Essential' : b <= 21 ? 'Athletic' : b <= 26 ? 'Fit' : b <= 32 ? 'Average' : 'Higher'; return b <= 7 ? 'Essential' : b <= 13 ? 'Athletic' : b <= 18 ? 'Fit' : b <= 25 ? 'Average' : 'Higher'; }
function obProfile(){ return { name: OB.name || '', age: +OB.age, sex: OB.sex, height: +OB.height, weight: +OB.weight, bf: OB.bf, meas: Object.fromEntries(Object.entries(OB.meas).filter(([k,v]) => v !== '' && v != null).map(([k,v]) => [k, +v])), experience: OB.experience || 'beginner', lifts: Object.fromEntries(Object.entries(OB.lifts).filter(([k,v]) => v !== '' && v != null).map(([k,v]) => [k, +v])), shape: OB.shape, fatDist: OB.fatDist, goal: OB.goal || 'maintain', physiqueGoal: OB.physiqueGoal, activity: OB.activity || 'light', occupation: OB.occupation, steps: OB.steps ? +OB.steps : null, sleepHours: +OB.sleepHours, sleepQuality: OB.sleepQuality, diet: OB.diet, injuries: OB.injuries.filter(x => x !== 'none'), days: +OB.days || 3, equipment: OB.equipment, startDate: dayKey() }; }
function trainingProfile(p){
  const d = p.days || 3;
  if (d <= 3) return {name:'Full body · ' + d + ' days', days:['Full body A','Full body B','Full body A'], desc:'Each session trains the whole body with compound lifts, giving every muscle 2–3 stimuli per week. Ideal for ' + (p.experience === 'beginner' ? 'building a base' : 'efficient progress') + '.'};
  if (d === 4) return {name:'Upper / Lower · 4 days', days:['Upper','Lower','Upper','Lower'], desc:'Two upper and two lower sessions per week, so each muscle is trained twice with enough recovery between.'};
  if (d === 5) return {name:'Push / Pull / Legs + Upper / Lower · 5 days', days:['Push','Pull','Legs','Upper','Lower'], desc:'Higher weekly volume per muscle while keeping sessions focused.'};
  return {name:'Push / Pull / Legs · ' + d + ' days', days:['Push','Pull','Legs','Push','Pull','Legs'], desc:'Each muscle trained about twice per week. Schedule at least one full rest day.'};
}
async function showObPhotos(){ const box = $('#obPhotoPrev'); if (!box) return; box.innerHTML = ''; for (const id of OB.photos) { const b = await Vault.getPhoto(id); if (b) box.innerHTML += '<img class="photo" src="' + URL.createObjectURL(b) + '">'; } }
async function compressImage(file, maxSide=900, q=0.78){ const img = await createImageBitmap(file).catch(() => null); if (!img) throw new Error('Could not read image'); const sc = Math.min(1, maxSide / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width*sc); c.height = Math.round(img.height*sc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return new Promise(res => c.toBlob(b => res(b), 'image/jpeg', q)); }

$('#s-ob').addEventListener('input', e => {
  const f = e.target.closest('[data-obf]'); if (!f) return; const k = f.dataset.obf;
  if (k.startsWith('meas.')) OB.meas[k.slice(5)] = f.value; else if (k.startsWith('lifts.')) OB.lifts[k.slice(6)] = f.value; else OB[k] = f.type === 'range' ? +f.value : f.value;
  if (k === 'sleepHours') renderOb();
});
$('#s-ob').addEventListener('change', async e => {
  if (e.target.id === 'obPhoto') { await Vault.initMeta(); for (const file of Array.from(e.target.files || [])) { try { const b = await compressImage(file); const id = uid(); await Vault.putPhoto(id, b); OB.photos.push(id); } catch(err) { toast(err.message); } } showObPhotos(); }
});
$('#s-ob').addEventListener('click', async e => {
  const o = e.target.closest('[data-ob]');
  if (o) { const k = o.dataset.ob; let v = o.dataset.v; if (k === 'bf' || k === 'days') v = +v; OB[k] = v; haptic(); renderOb(); return; }
  const inj = e.target.closest('[data-inj]'); if (inj) { const v = inj.dataset.inj; if (v === 'none') OB.injuries = ['none']; else { OB.injuries = OB.injuries.filter(x => x !== 'none'); OB.injuries.includes(v) ? OB.injuries = OB.injuries.filter(x => x !== v) : OB.injuries.push(v); } renderOb(); return; }
  const eq = e.target.closest('[data-eq]'); if (eq) { const v = eq.dataset.eq; OB.equipment.includes(v) ? OB.equipment = OB.equipment.filter(x => x !== v) : OB.equipment.push(v); renderOb(); return; }
  if (e.target.closest('#obSetPin')) { await Vault.initMeta(); showLock('set'); return; }
  if (e.target.closest('#obNoPin')) { obIdx++; renderOb(); return; }
  const nav = e.target.closest('[data-obnav]'); if (!nav) return;
  const dir = nav.dataset.obnav;
  if (dir === '-1') { obIdx = Math.max(0, obIdx - 1); renderOb(); return; }
  if (dir === '1') { const err = validateOb(OB_STEPS[obIdx]); if (err) { toast(err); return; } if (OB_STEPS[obIdx] === 'result') { await finishOnboarding(); return; } }
  obIdx = Math.min(OB_STEPS.length - 1, obIdx + 1); renderOb();
});
function validateOb(st){
  if (st === 'basics') { if (!(+OB.age >= 13 && +OB.age <= 100)) return 'Enter an age between 13 and 100.'; if (!OB.sex) return 'Choose male or female for the formulas.'; }
  if (st === 'body') { if (!(+OB.height >= 100 && +OB.height <= 250)) return 'Enter your height in cm (100–250).'; if (!(+OB.weight >= 30 && +OB.weight <= 350)) return 'Enter your weight in kg (30–350).'; }
  if (st === 'experience' && !OB.experience) return 'Choose your training experience.';
  if (st === 'goal' && !OB.goal) return 'Choose a goal.';
  if (st === 'activity' && !OB.activity) return 'Choose your daily activity.';
  return '';
}
async function finishOnboarding(){
  await Vault.initMeta();
  const s = Vault.state ? migrate(Vault.state) : emptyState();
  const prof = obProfile(); s.profile = prof;
  s.measurements.push({date: dayKey(), ts: Date.now(), weight: prof.weight, bf: prof.bf, meas: prof.meas, start: true});
  for (const id of OB.photos) s.photos.push({id, date: dayKey(), ts: Date.now(), view: ''});
  Vault.state = s; await Vault.save();
  $('#topbar').style.display = ''; $('#nav').style.display = '';
  go('body');
}
function physiqueFrom(s, m){
  m = m || latestMeasurement(s) || {};
  const p = s.profile;
  const dev = Math.min(1, (s.workouts || []).filter(w => !m.date || w.date <= m.date).length / 120);
  return { height: p.height, weight: m.weight || p.weight, bf: m.bf != null ? m.bf : p.bf, meas: Object.assign({}, p.meas || {}, m.meas || {}), dev };
}
