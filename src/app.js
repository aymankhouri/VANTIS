
/* ===== VANTIS app ===== */
const S = () => Vault.state;
let route = 'body';
let toastT = null;
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
function haptic(){ try { if (navigator.vibrate) navigator.vibrate(8); } catch(e){} }
let saveT = null;
function save(){ clearTimeout(saveT); saveT = setTimeout(() => Vault.save().catch(e => toast('Could not save: ' + e.message)), 150); }
async function saveNow(){ clearTimeout(saveT); await Vault.save(); }

/* ---------- sheets ---------- */
function openSheet(html){ const sh = $('#sheet'); $('#sheetPanel').innerHTML = '<div class="grab"></div>' + html; sh.classList.add('on'); sh.scrollTop = 0; $('#sheetPanel').scrollTop = 0; }
function closeSheet(){ $('#sheet').classList.remove('on'); }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
function confirmSheet(title, text, okLabel, danger){ return new Promise(res => { openSheet('<h2>' + esc(title) + '</h2><p class="muted">' + text + '</p><div class="row" style="margin-top:14px"><button class="btn block" data-c="0">Cancel</button><button class="btn block ' + (danger ? 'danger' : 'pri') + '" data-c="1">' + esc(okLabel) + '</button></div>'); $('#sheetPanel').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; closeSheet(); res(b.dataset.c === '1'); }; }); }
function download(name, text, type){ const blob = new Blob([text], {type: type || 'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500); }

/* ---------- lock screen ---------- */
let lockBuf = '', lockMode = 'unlock', lockFirst = '';
function showLock(mode){
  lockMode = mode || 'unlock'; lockBuf = ''; lockFirst = '';
  const el = $('#lock'); el.classList.add('on');
  renderLock();
}
function renderLock(msg){
  const title = lockMode === 'unlock' ? 'Enter passcode' : lockMode === 'set' ? (lockFirst ? 'Confirm passcode' : 'Create a passcode') : 'Enter current passcode';
  $('#lock').innerHTML = '<div class="lockwrap"><img src="icon-192.png" alt=""><div class="big" style="letter-spacing:.3em;font-size:20px">VANTIS</div><div class="muted small" style="margin-top:6px">' + esc(msg || title) + '</div>' +
    '<div class="dots' + (msg && /Wrong/.test(msg) ? ' err' : '') + '">' + [0,1,2,3,4,5].map(i => '<i class="' + (i < lockBuf.length ? 'on' : '') + '"></i>').join('') + '</div>' +
    '<div class="pad">' + [1,2,3,4,5,6,7,8,9].map(n => '<button data-k="' + n + '">' + n + '</button>').join('') + '<button class="fn" data-k="cancel">' + (lockMode === 'unlock' ? '' : 'Cancel') + '</button><button data-k="0">0</button><button class="fn" data-k="del">Delete</button></div>' +
    '<p class="muted xs" style="margin-top:22px;max-width:300px">Your data is encrypted on this phone with a key derived from your passcode. If you forget it, it can only be restored from a backup file.</p></div>';
}
$('#lock').addEventListener('click', async e => {
  const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; haptic();
  if (k === 'cancel') { if (lockMode !== 'unlock') { $('#lock').classList.remove('on'); } return; }
  if (k === 'del') { lockBuf = lockBuf.slice(0, -1); renderLock(); return; }
  if (lockBuf.length >= 6) return;
  lockBuf += k; renderLock();
  if (lockBuf.length < 6) return;
  const pin = lockBuf;
  if (lockMode === 'unlock') {
    const ok = await Vault.unlock(pin);
    if (!ok) { lockBuf = ''; renderLock('Wrong passcode'); return; }
    $('#lock').classList.remove('on'); afterUnlock();
  } else if (lockMode === 'verify') {
    const ok = await Vault.unlock(pin); lockBuf = '';
    if (!ok) { renderLock('Wrong passcode'); return; }
    $('#lock').classList.remove('on'); if (window._verified) { const f = window._verified; window._verified = null; f(); }
  } else if (lockMode === 'set') {
    if (!lockFirst) { lockFirst = pin; lockBuf = ''; renderLock(); return; }
    if (lockFirst !== pin) { lockFirst = ''; lockBuf = ''; renderLock('Passcodes did not match. Try again'); return; }
    await Vault.setPasscode(pin); $('#lock').classList.remove('on'); toast('Passcode set. Data encrypted.'); if (route === 'settings') render();
  }
});
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); saveNow(); }
  else if (Vault.meta && Vault.meta.locked && Vault.key && hiddenAt) { const mins = (Vault.meta.settings && Vault.meta.settings.autoLockMin) || 0; if (mins >= 0 && Date.now() - hiddenAt >= mins * 60000 && !$('#lock').classList.contains('on')) { Vault.key = null; showLock('unlock'); } }
});

/* ---------- navigation ---------- */
function go(r){ route = r; render(); window.scrollTo(0, 0); }
$$('.nav button').forEach(b => b.addEventListener('click', () => { haptic(); if (b.dataset.go === 'log') { openLogMenu(); return; } go(b.dataset.go); }));
$('#settingsBtn').addEventListener('click', () => go('settings'));
function openLogMenu(){
  openSheet('<h2>Log</h2><div class="list">' +
    '<button class="opt" data-l="workout"><span class="ic">▶</span><span><b>Start or log a workout</b><small>Live session, routine or text entry</small></span></button>' +
    '<button class="opt" data-l="food"><span class="ic">◆</span><span><b>Log food</b><small>Type it, search, or repeat a meal</small></span></button>' +
    '<button class="opt" data-l="measure"><span class="ic">◎</span><span><b>Body measurements</b><small>Weight, body fat, tape measurements</small></span></button>' +
    '<button class="opt" data-l="sleep"><span class="ic">☾</span><span><b>Sleep and recovery</b><small>Hours slept and quality</small></span></button>' +
    '<button class="opt" data-l="photo"><span class="ic">▣</span><span><b>Progress photo</b><small>Stored privately on this phone</small></span></button></div>');
  $('#sheetPanel').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; closeSheet(); ({workout: () => go('train'), food: () => go('fuel'), measure: openMeasurementSheet, sleep: openSleepSheet, photo: openPhotoSheet})[b.dataset.l](); };
}

function render(){
  const s = S();
  $$('.screen').forEach(x => x.classList.remove('on'));
  const map = {body:'s-body', train:'s-train', fuel:'s-fuel', science:'s-science', you:'s-you', settings:'s-settings'};
  const el = $('#' + (map[route] || 's-body')); el.classList.add('on');
  $$('.nav button').forEach(b => b.classList.toggle('on', b.dataset.go === route));
  $('#nav').style.display = '';
  const lv = levelInfo(s); $('#lvlChip').innerHTML = 'LV <i>' + lv.level + '</i> · ' + fmt(lv.xp) + ' XP';
  if (route === 'body') renderBodyScreen(el);
  else if (route === 'train') renderTrain(el);
  else if (route === 'fuel') renderFuel(el);
  else if (route === 'science') renderScience(el);
  else if (route === 'you') renderYou(el);
  else if (route === 'settings') renderSettings(el);
  checkAchievements();
}

/* ---------- boot ---------- */
async function boot(){
  const nj = $('#nojs'); if (nj) nj.remove();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch(e){}
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  await Vault.loadMeta();
  if (!Vault.meta) { startOnboarding(null); return; }
  if (Vault.meta.locked) { showLock('unlock'); return; }
  await Vault.openPlain();
  afterUnlock();
}
function afterUnlock(){
  if (!Vault.state || !Vault.state.profile) { startOnboarding(Vault.state); return; }
  migrate(Vault.state);
  const d = $('#draft'); // resume active workout banner handled in train
  go('body');
}
window.addEventListener('error', e => { console.error(e.message); });
boot().catch(e => { console.error(e); toast('Startup error: ' + e.message); });
