
/* ===== Character (You) and Settings ===== */
function renderYou(el){
  const s = S(); const lv = levelInfo(s); const st = streakInfo(s); const dv = muscleDev(s);
  let h = '<div class="row between" style="margin:2px 2px 12px"><div><div class="h-eyebrow">Character</div><div class="big" style="font-size:19px;letter-spacing:.06em">' + esc((s.profile.name || 'YOUR').toUpperCase()) + ' PROGRESS</div></div></div>';
  h += '<div class="card glow"><div class="row"><div class="ring">' + ringSvg(lv.progress, 104, '#8b6cff') + '<div class="c"><b>' + lv.level + '</b><small>level</small></div></div><div style="flex:1"><div class="big" style="font-size:18px;letter-spacing:.1em;color:#c9b6ff">' + rankName(lv.level).toUpperCase() + '</div><div class="muted small">' + fmt(lv.into) + ' / ' + fmt(lv.need) + ' XP to level ' + (lv.level + 1) + '</div><div class="row" style="margin-top:8px;gap:14px"><div><b class="big">' + st.streak + '</b> <span class="muted small">day streak</span></div><div><b class="big">' + st.best + '</b> <span class="muted small">best</span></div></div></div></div><p class="muted xs" style="margin:8px 0 0">Streaks count planned rest days. XP rewards training, nutrition, recovery and consistency, and is capped when volume gets excessive.</p></div>';
  // rankings vs past self
  h += '<div class="sec"><h2>You vs your past self</h2></div><div class="card">' + pastSelfHtml(s) + '</div>';
  // muscle levels
  h += '<div class="sec"><h2>Muscle levels</h2></div><div class="card"><div class="grid2">' + MUSCLE_IDS.filter(m => !['neck','serratus'].includes(m)).map(m => { const l = muscleLevel(dv.sets[m]); return '<div class="stat"><div class="k">' + MUSCLES[m].name + '</div><div class="row between"><b class="big" style="font-size:16px">Lv ' + l.level + '</b><span class="xs muted">' + round(dv.sets[m]) + ' sets</span></div><div class="lvlbar"><i style="width:' + Math.round(l.progress*100) + '%"></i></div></div>'; }).join('') + '</div></div>';
  // achievements
  const un = ACHIEVEMENTS.filter(a => s.achievements[a.id]).length;
  h += '<div class="sec"><h2>Achievements</h2><span class="muted small">' + un + ' / ' + ACHIEVEMENTS.length + '</span></div><div class="ach">' + ACHIEVEMENTS.map(a => '<div class="' + (s.achievements[a.id] ? 'on' : '') + '"><div class="ai">' + a.icon + '</div><b>' + a.name + '</b><small>' + a.desc + '</small></div>').join('') + '</div>';
  // monthly report
  h += '<div class="sec"><h2>Monthly transformation report</h2></div><div class="card">' + monthlyReportHtml(s) + '</div>';
  h += '<div class="card"><div class="h-eyebrow">Coach note</div><p class="small" style="margin:6px 0 0">' + motivation(s) + '</p></div>';
  h += '<div class="row"><button class="btn block" id="youPhotos">Progress photos</button><button class="btn block" id="youSettings">Settings</button></div>';
  el.innerHTML = h;
}
function pastSelfHtml(s){
  const today = dayKey(); const ago = addDays(today, -28);
  const rows = [];
  mainLifts(s).forEach(([n, l]) => { const now = bestLift(s, n); const then = bestLift(s, n, addDays(ago, 1)); if (now) rows.push([l + ' e1RM', then ? round(then,1) + ' kg' : '–', round(now,1) + ' kg', then ? round((now-then)/then*100) : null]); });
  const mNow = latestMeasurement(s), mThen = latestMeasurement(s, ago);
  if (mNow && mThen && mNow !== mThen) { rows.push(['Weight', mThen.weight + ' kg', mNow.weight + ' kg', null]); if (mNow.bf != null && mThen.bf != null) rows.push(['Body fat (est.)', mThen.bf + '%', mNow.bf + '%', null]); }
  const vNow = s.workouts.filter(w => w.date > ago).length; const vThen = s.workouts.filter(w => w.date <= ago && w.date > addDays(ago, -28)).length;
  rows.push(['Sessions / 4 weeks', vThen, vNow, null]);
  return '<table class="t"><tr><th></th><th>4 weeks ago</th><th>Now</th><th></th></tr>' + rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td><b>' + r[2] + '</b></td><td style="color:var(--good)">' + (r[3] != null ? (r[3] >= 0 ? '+' : '') + r[3] + '%' : '') + '</td></tr>').join('') + '</table>';
}
function monthlyReportHtml(s){
  const end = dayKey(), start = addDays(end, -29), pStart = addDays(end, -59);
  const inR = (d, a, b) => d >= a && d <= b;
  const ws = s.workouts.filter(w => inR(w.date, start, end)), wp = s.workouts.filter(w => inR(w.date, pStart, addDays(start, -1)));
  const vol = ws.reduce((a,w)=>a+workoutVolume(w),0), volp = wp.reduce((a,w)=>a+workoutVolume(w),0);
  const prs = ws.reduce((a,w)=>a+(w.prs?w.prs.length:0),0);
  const mNow = latestMeasurement(s), mThen = latestMeasurement(s, start);
  const foodDays = new Set(s.foods.filter(f => inR(f.date, start, end)).map(f => f.date)).size;
  const sl = s.sleep.filter(x => inR(x.date, start, end));
  const xp = s.xpLog.filter(x => inR(x.date, start, end)).reduce((a,x)=>a+x.xp,0);
  if (!ws.length && !foodDays) return '<p class="muted small">Your first monthly report appears once you start logging workouts or food.</p>';
  return '<div class="grid3"><div class="stat"><div class="k">Sessions</div><div class="v" style="font-size:18px">' + ws.length + '</div><div class="muted xs">prev. ' + wp.length + '</div></div><div class="stat"><div class="k">Volume</div><div class="v" style="font-size:18px">' + fmt(vol) + '<small>kg</small></div><div class="muted xs">' + (volp ? (vol >= volp ? '+' : '') + round((vol-volp)/volp*100) + '% vs prev.' : 'prev. –') + '</div></div><div class="stat"><div class="k">Records</div><div class="v" style="font-size:18px">' + prs + '</div></div>' +
    '<div class="stat"><div class="k">Weight change <span class="tag m">M</span></div><div class="v" style="font-size:18px">' + (mNow && mThen && mNow !== mThen ? ((mNow.weight-mThen.weight)>0?'+':'') + round(mNow.weight-mThen.weight,1) : '–') + '<small>kg</small></div></div><div class="stat"><div class="k">Food logged</div><div class="v" style="font-size:18px">' + foodDays + '<small>/ 30 days</small></div></div><div class="stat"><div class="k">Avg sleep</div><div class="v" style="font-size:18px">' + (sl.length ? round(sl.reduce((a,x)=>a+x.hours,0)/sl.length,1) : '–') + '<small>h</small></div></div></div><p class="muted small" style="margin:8px 0 0">' + fmt(xp) + ' XP earned in the last 30 days.</p>';
}
function motivation(s){
  const st = streakInfo(s); const ms = muscleState(s); const rd = readiness(ms);
  const msgs = [];
  if (rd < 50) msgs.push('Your body is asking for recovery. Easy movement, good food and sleep today will make the next session better.');
  if (st.streak >= 7) msgs.push(st.streak + ' days of consistency. Progress is built from days like these.');
  if (s.workouts.length === 0) msgs.push('Every transformation starts with one logged session. Your twin is ready when you are.');
  msgs.push('Train hard, recover fully, repeat. Sustainable progress beats heroic weeks.');
  const i = daysBetween('2026-01-01', dayKey()) % msgs.length;
  return msgs[i];
}
$('#s-you').addEventListener('click', e => { if (e.target.closest('#youPhotos')) openPhotoSheet(); if (e.target.closest('#youSettings')) go('settings'); });

/* ---------- settings ---------- */
function renderSettings(el){
  const s = S(); const p = s.profile; const locked = !!(Vault.meta && Vault.meta.locked);
  const auto = (Vault.meta.settings && Vault.meta.settings.autoLockMin) ?? 5;
  let h = '<div class="row between" style="margin:2px 2px 12px"><div><div class="h-eyebrow">Settings</div><div class="big" style="font-size:19px;letter-spacing:.06em">PROFILE AND DATA</div></div><button class="btn sm" id="setBack">Done</button></div>';
  h += '<div class="card"><h3>Privacy</h3><p class="muted small">Your data lives only on this phone, in this app\'s storage. Nothing is uploaded to a server. ' + (locked ? 'It is encrypted with your passcode.' : 'It is not encrypted because no passcode is set.') + ' Clearing Safari website data or deleting the app removes it, so keep a backup.</p>' +
    '<div class="row between" style="margin-top:8px"><span>Passcode lock</span><button class="switch' + (locked ? ' on' : '') + '" id="pinToggle" aria-label="Passcode lock"></button></div>' +
    (locked ? '<div class="row between" style="margin-top:10px"><span>Auto-lock</span><select id="autoLock" style="width:auto">' + [[0,'Immediately'],[1,'After 1 min'],[5,'After 5 min'],[15,'After 15 min'],[60,'After 1 hour']].map(([v,l]) => '<option value="' + v + '"' + (auto===v?' selected':'') + '>' + l + '</option>').join('') + '</select></div><button class="btn sm" id="changePin" style="margin-top:10px">Change passcode</button> <button class="btn sm" id="lockNow">Lock now</button>' : '') + '</div>';
  h += '<div class="card"><h3>Backup</h3><p class="muted small">' + (s.lastBackup ? 'Last backup: ' + new Date(s.lastBackup).toLocaleString('en-GB') : 'No backup yet. Export regularly and keep the file somewhere safe.') + '</p><div class="grid2"><button class="btn" id="expEnc">Encrypted backup</button><button class="btn" id="expPlain">Plain JSON export</button></div><button class="btn block" id="impBtn" style="margin-top:8px">Restore from backup</button><input type="file" id="impFile" accept="application/json,.json" style="display:none"></div>';
  h += '<div class="card"><h3>Profile and assessment</h3><div class="grid2"><div class="field"><label class="f">Name</label><input data-pf="name" value="' + esc(p.name || '') + '"></div><div class="field"><label class="f">Age</label><input type="number" data-pf="age" value="' + p.age + '"></div><div class="field"><label class="f">Height (cm)</label><input type="number" data-pf="height" value="' + p.height + '"></div><div class="field"><label class="f">Training days / week</label><input type="number" min="1" max="7" data-pf="days" value="' + p.days + '"></div></div>' +
    '<div class="field"><label class="f">Goal</label><select data-pf="goal">' + Object.keys(GOALS).map(k => '<option value="' + k + '"' + (p.goal===k?' selected':'') + '>' + GOALS[k].label + '</option>').join('') + '</select></div>' +
    '<div class="field"><label class="f">Daily activity</label><select data-pf="activity">' + Object.keys(ACTIVITY).map(k => '<option value="' + k + '"' + (p.activity===k?' selected':'') + '>' + ACTIVITY[k].label + '</option>').join('') + '</select></div>' +
    '<div class="field"><label class="f">Experience</label><select data-pf="experience">' + [['beginner','Beginner'],['intermediate','Intermediate'],['advanced','Advanced']].map(([k,l]) => '<option value="' + k + '"' + (p.experience===k?' selected':'') + '>' + l + '</option>').join('') + '</select></div>' +
    '<div class="field"><label class="f">Diet</label><select data-pf="diet">' + [['omnivore','Omnivore'],['pescatarian','Pescatarian'],['vegetarian','Vegetarian'],['vegan','Vegan'],['halal','Halal']].map(([k,l]) => '<option value="' + k + '"' + (p.diet===k?' selected':'') + '>' + l + '</option>').join('') + '</select></div>' +
    '<button class="btn block" data-logmeas="1">Update measurements</button></div>';
  const t = targets(s);
  h += '<div class="card"><h3>Current targets <span class="tag e">Estimated</span></h3><div class="grid3"><div class="stat"><div class="k">Calories</div><div class="v" style="font-size:17px">' + fmt(t.kcal) + '</div></div><div class="stat"><div class="k">Protein</div><div class="v" style="font-size:17px">' + t.protein + '<small>g</small></div></div><div class="stat"><div class="k">Water</div><div class="v" style="font-size:17px">' + fmt(t.water) + '<small>ml</small></div></div></div></div>';
  h += '<div class="card"><h3>Install on iPhone</h3><p class="muted small">In Safari, tap Share, then “Add to Home Screen”. VANTIS opens full screen like an app and works offline.</p></div>';
  h += '<div class="card" style="border-color:rgba(255,77,109,.35)"><h3>Delete everything</h3><p class="muted small">Permanently removes your profile, logs, photos and settings from this phone.</p><button class="btn danger block" id="wipeBtn">Delete all data</button></div>';
  h += '<p class="muted xs" style="text-align:center">VANTIS · Digital twin · v1.0</p>';
  el.innerHTML = h;
}
$('#s-settings').addEventListener('change', async e => {
  const t = e.target; const s = S();
  if (t.dataset.pf) { const k = t.dataset.pf; s.profile[k] = ['age','height','days'].includes(k) ? +t.value : t.value; save(); toast('Saved.'); return; }
  if (t.id === 'autoLock') { Vault.meta.settings = Vault.meta.settings || {}; Vault.meta.settings.autoLockMin = +t.value; await kvSet('meta', Vault.meta); return; }
  if (t.id === 'impFile' && t.files[0]) { await importBackupFile(t.files[0]); t.value = ''; }
});
$('#s-settings').addEventListener('click', async e => {
  const s = S();
  if (e.target.closest('#setBack')) { go('body'); return; }
  if (e.target.closest('[data-logmeas]')) { openMeasurementSheet(); return; }
  if (e.target.closest('#pinToggle')) { if (Vault.meta.locked) { if (await confirmSheet('Turn off passcode?', 'Your data will stay on this phone but will no longer be encrypted.', 'Turn off', true)) { await Vault.removePasscode(); renderSettings($('#s-settings')); } } else showLock('set'); return; }
  if (e.target.closest('#changePin')) { showLock('set'); return; }
  if (e.target.closest('#lockNow')) { await saveNow(); Vault.key = null; showLock('unlock'); return; }
  if (e.target.closest('#expPlain')) { const data = await Vault.exportAll(true); download('vantis-export-' + dayKey() + '.json', JSON.stringify(data)); s.lastBackup = Date.now(); save(); toast('Export created.'); return; }
  if (e.target.closest('#expEnc')) { openSheet('<h2>Encrypted backup</h2><p class="muted small">Choose a backup password (at least 6 characters). You will need it to restore.</p><div class="field"><input type="password" id="bkPw" autocomplete="new-password" placeholder="Backup password"></div><button class="btn pri block" id="bkGo">Create backup</button>'); $('#sheetPanel').onclick = async ev => { if (ev.target.id !== 'bkGo') return; const pw = $('#bkPw').value; if (pw.length < 6) { toast('Use at least 6 characters.'); return; } const data = await Vault.exportAll(true); const salt = crypto.getRandomValues(new Uint8Array(16)); const key = await deriveKey(pw, salt, PBKDF2_ITER); const blob = await encryptJSON(data, key); download('vantis-backup-' + dayKey() + '.json', JSON.stringify({app:'VANTIS', encrypted:true, salt: b64(salt), iter: PBKDF2_ITER, iv: blob.iv, ct: blob.ct})); s.lastBackup = Date.now(); save(); closeSheet(); toast('Encrypted backup created.'); }; return; }
  if (e.target.closest('#impBtn')) { $('#impFile').click(); return; }
  if (e.target.closest('#wipeBtn')) { if (await confirmSheet('Delete all data?', 'This cannot be undone. Export a backup first if you might want your data later.', 'Delete everything', true)) { if (await confirmSheet('Are you sure?', 'All workouts, food logs, measurements and photos on this phone will be erased.', 'Yes, delete', true)) { await Vault.wipe(); location.reload(); } } return; }
});
async function importBackupFile(file){
  try {
    let data = JSON.parse(await file.text());
    if (data.encrypted) {
      const pw = await new Promise(res => { openSheet('<h2>Encrypted backup</h2><div class="field"><input type="password" id="rsPw" placeholder="Backup password"></div><button class="btn pri block" id="rsGo">Unlock backup</button>'); $('#sheetPanel').onclick = ev => { if (ev.target.id === 'rsGo') { const v = $('#rsPw').value; closeSheet(); res(v); } }; });
      const key = await deriveKey(pw, unb64(data.salt), data.iter || PBKDF2_ITER);
      try { data = await decryptJSON(data, key); } catch(err) { toast('Wrong password or damaged file.'); return; }
    }
    if (!data || data.app !== 'VANTIS') { toast('This file is not a VANTIS backup.'); return; }
    if (!(await confirmSheet('Restore backup?', 'This replaces the data currently on this phone with the backup from ' + new Date(data.exportedAt).toLocaleString('en-GB') + '.', 'Restore'))) return;
    await Vault.importAll(data); toast('Backup restored.'); setTimeout(() => location.reload(), 600);
  } catch(err) { toast('Could not read that file.'); }
}
