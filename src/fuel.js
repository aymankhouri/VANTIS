
/* ===== Nutrition ===== */
let FUEL_DAY = null;
function renderFuel(el){
  const s = S(); const day = FUEL_DAY || dayKey();
  const t = targets(s, day); const foods = dayFoods(s, day); const tot = sumFoods(foods);
  const burned = s.workouts.filter(w => w.date === day).reduce((a,w) => a + workoutKcal(s, w), 0);
  const water = s.water[day] || 0;
  const remain = t.kcal - tot.kcal;
  const balance = tot.kcal - t.tdee; // vs maintenance
  let h = '<div class="row between" style="margin:2px 2px 12px"><div><div class="h-eyebrow">Nutrition</div><div class="big" style="font-size:19px;letter-spacing:.06em">FUEL LOG</div></div><div class="row"><button class="iconbtn" data-fday="-1">‹</button><b class="small">' + (day === dayKey() ? 'Today' : fmtDate(day, {weekday:'short', day:'numeric', month:'short'})) + '</b><button class="iconbtn" data-fday="1"' + (day >= dayKey() ? ' disabled style="opacity:.3"' : '') + '>›</button></div></div>';
  h += '<div class="card glow"><div class="kcalring"><div class="ring">' + ringSvg(clamp(tot.kcal / t.kcal, 0, 1), 118, '#22d8ff') + '<div class="c"><b>' + fmt(Math.abs(remain)) + '</b><small>' + (remain >= 0 ? 'kcal left' : 'kcal over') + '</small></div></div><div class="macros">' +
    macroBar('Protein', tot.p, t.protein, 'g', '#2ee6a6') + macroBar('Carbs', tot.c, t.carbs, 'g', '#ffb547') + macroBar('Fat', tot.f, t.fat, 'g', '#ff7ab8') + macroBar('Fibre', tot.fib, t.fibre, 'g', '#8b6cff') + '</div></div>' +
    '<hr class="d"><div class="row between small"><span class="muted">Eaten <b style="color:var(--txt)">' + fmt(tot.kcal) + '</b> · Target <b style="color:var(--txt)">' + fmt(t.kcal) + '</b> <span class="tag e">Est.</span></span><span class="muted">Maintenance ' + fmt(t.tdee) + '</span></div>' +
    '<div class="small" style="margin-top:4px">' + (tot.kcal ? 'Versus maintenance: <b style="color:' + (balance > 0 ? 'var(--warn)' : 'var(--cyan2)') + '">' + (balance > 0 ? '+' : '') + fmt(balance) + ' kcal ' + (balance > 0 ? 'surplus' : 'deficit') + '</b>' : 'Log food to see your surplus or deficit.') + (burned ? ' <span class="muted">· Training ~' + burned + ' kcal</span>' : '') + '</div>' +
    (t.adaptive ? '<div class="xs muted" style="margin-top:4px">' + esc(t.note) + '</div>' : '<div class="xs muted" style="margin-top:4px">Targets adapt automatically once you have about a week of weigh-ins.</div>') + '</div>';
  // water
  h += '<div class="card"><div class="row between"><div><h3>Water</h3><small class="muted">' + fmt(water) + ' / ' + fmt(t.water) + ' ml</small></div><div class="row"><button class="btn sm" data-water="-250">−</button><button class="btn sm" data-water="250">+250 ml</button><button class="btn sm" data-water="500">+500 ml</button></div></div><div class="bar" style="margin-top:10px"><i style="width:' + clamp(water / t.water * 100, 0, 100) + '%"></i></div></div>';
  h += '<div class="card glow"><h3>Log food</h3><textarea id="foodText" rows="2" placeholder="2 eggs, 100g chicken breast, banana" style="margin-top:8px"></textarea><div class="row" style="margin-top:8px"><button class="btn pri block" id="foodParse">Add from text</button><button class="btn" id="foodSearch">Search</button></div></div>';
  // quick repeat
  const quick = quickFoods(s);
  if (quick.length) h += '<div class="sec"><h2>Quick repeat</h2></div><div class="chips">' + quick.map((q, i) => '<button class="chip" data-quick="' + i + '">+ ' + esc(q.name) + ' <span class="muted">' + fmt(q.kcal) + '</span></button>').join('') + '</div>';
  if (s.savedMeals.length) h += '<div class="sec"><h2>Saved meals</h2></div><div class="chips">' + s.savedMeals.map(m => '<button class="chip" data-meal="' + m.id + '">+ ' + esc(m.name) + ' <span class="muted">' + fmt(sumFoods(m.items).kcal) + '</span></button>').join('') + '<button class="chip" id="manageMeals">Manage</button></div>';
  // entries by meal
  h += '<div class="sec"><h2>Today\'s entries</h2>' + (foods.length ? '<button class="link" id="saveMealBtn">Save as meal</button>' : '') + '</div>';
  if (!foods.length) h += '<div class="empty">Nothing logged for this day yet.</div>';
  else {
    const meals = ['Breakfast','Lunch','Dinner','Snacks'];
    meals.forEach(mn => { const list = foods.filter(f => (f.meal || 'Snacks') === mn); if (!list.length) return; h += '<div class="card"><div class="row between"><h3>' + mn + '</h3><small class="muted">' + fmt(sumFoods(list).kcal) + ' kcal</small></div><div class="list">' + list.map(f => '<div class="li"><button class="grow" data-editfood="' + f.id + '" style="text-align:left"><b>' + esc(f.name) + (f.fav ? ' ★' : '') + '</b><small>' + fmt(f.grams) + ' g · P ' + round(f.p,1) + ' · C ' + round(f.c,1) + ' · F ' + round(f.f,1) + '</small></button><b class="big" style="font-size:14px">' + fmt(f.kcal) + '</b><button class="muted" data-delfood="' + f.id + '">✕</button></div>').join('') + '</div></div>'; });
  }
  el.innerHTML = h;
}
function ringSvg(p, size, color){ const r = size/2 - 9, c = 2*Math.PI*r; return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '"><circle cx="' + size/2 + '" cy="' + size/2 + '" r="' + r + '" stroke="rgba(120,160,220,.14)" stroke-width="9" fill="none"/><circle cx="' + size/2 + '" cy="' + size/2 + '" r="' + r + '" stroke="' + color + '" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c*(1-p)) + '" style="transition:stroke-dashoffset .8s ease;filter:drop-shadow(0 0 6px ' + color + ')"/></svg>'; }
function macroBar(label, v, t, u, col){ return '<div class="m"><div class="l"><span>' + label + '</span><span class="muted">' + round(v,1) + ' / ' + t + ' ' + u + '</span></div><div class="bar"><i style="width:' + clamp(v / (t||1) * 100, 0, 100) + '%;background:' + col + '"></i></div></div>'; }
function quickFoods(s){
  const seen = new Set(); const out = [];
  const favs = s.foods.filter(f => f.fav).slice().reverse();
  const recent = s.foods.slice().reverse();
  for (const f of favs.concat(recent)) { const k = f.name + '|' + f.grams; if (seen.has(k)) continue; seen.add(k); out.push(f); if (out.length >= 8) break; }
  return out;
}
function mealForNow(){ const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 21 ? 'Dinner' : 'Snacks'; }
function foodConfirmSheet(items, day){
  const s = S(); let meal = mealForNow();
  const draw = () => {
    let h = '<h2>Check your food</h2><p class="muted small">Adjust portions or the matched food before saving.</p><div class="seg" style="margin-bottom:10px">' + ['Breakfast','Lunch','Dinner','Snacks'].map(m => '<button data-mealpick="' + m + '" class="' + (meal===m?'on':'') + '">' + m + '</button>').join('') + '</div>';
    items.forEach((it, i) => {
      h += '<div class="excard"><div class="row"><div style="flex:1"><select data-fx="' + i + '">' + (it.foodId ? '' : '<option value="">Unmatched: ' + esc(it.query) + '</option>') + FOODS.concat(s.customFoods || []).slice().sort((a,b)=>a.name.localeCompare(b.name)).map(f => '<option value="' + f.id + '"' + (f.id === it.foodId ? ' selected' : '') + '>' + esc(f.name) + '</option>').join('') + '</select><div class="xs muted">“' + esc(it.raw) + '”</div></div><button class="btn sm" data-fdel="' + i + '">✕</button></div>' +
        '<div class="row" style="margin-top:8px"><div class="unit" style="flex:1"><input type="number" inputmode="decimal" data-fg="' + i + '" value="' + (it.grams || '') + '"><span>g / ml</span></div><b class="big" style="min-width:80px;text-align:right">' + fmt(it.kcal || 0) + ' kcal</b></div>' +
        (it.foodId ? '<div class="xs muted" style="margin-top:4px">P ' + round(it.p,1) + ' g · C ' + round(it.c,1) + ' g · F ' + round(it.f,1) + ' g · Fibre ' + round(it.fib,1) + ' g</div>' : '<div class="xs" style="color:var(--warn)">Choose a food from the list.</div>') + '</div>';
    });
    const tot = sumFoods(items.filter(i => i.foodId));
    h += '<div class="row between" style="margin:6px 2px 10px"><span class="muted">Total</span><b class="big">' + fmt(tot.kcal) + ' kcal · P ' + round(tot.p) + ' · C ' + round(tot.c) + ' · F ' + round(tot.f) + '</b></div><button class="btn pri block" id="foodSave">Add to log</button>';
    $('#sheetPanel').innerHTML = '<div class="grab"></div>' + h;
  };
  openSheet(''); draw();
  const panel = $('#sheetPanel');
  panel.oninput = e => { if (e.target.dataset.fg != null) { const it = items[+e.target.dataset.fg]; it.grams = +e.target.value || 0; const f = foodById(s, it.foodId); if (f) Object.assign(it, foodMacros(f, it.grams)); const card = e.target.closest('.excard'); card.querySelector('.big').textContent = fmt(it.kcal || 0) + ' kcal'; } };
  panel.onchange = e => { if (e.target.dataset.fx != null) { const it = items[+e.target.dataset.fx]; const f = foodById(s, e.target.value); if (f) { it.foodId = f.id; it.name = f.name; if (!it.grams) it.grams = f.portion; Object.assign(it, foodMacros(f, it.grams)); draw(); } } };
  panel.onclick = e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.mealpick) { meal = t.dataset.mealpick; draw(); } else if (t.dataset.fdel != null) { items.splice(+t.dataset.fdel, 1); draw(); } else if (t.id === 'foodSave') { const ok = items.filter(i => i.foodId && i.grams > 0); if (!ok.length) { toast('Nothing matched to add.'); return; } ok.forEach(it => s.foods.push({id: uid(), date: day, ts: Date.now(), foodId: it.foodId, name: it.name, grams: it.grams, meal, kcal: it.kcal, p: it.p, c: it.c, f: it.f, fib: it.fib})); save(); closeSheet(); renderFuel($('#s-fuel')); toast('Added ' + ok.length + ' item' + (ok.length > 1 ? 's' : '') + '.'); checkMissionsXP(); } };
}
function foodSearchSheet(day){
  const s = S();
  openSheet('<h2>Search foods</h2><input id="fsQ" placeholder="Search ' + FOODS.length + ' UK foods…" autocomplete="off"><div class="card list" id="fsList" style="margin-top:10px">' + foodListHtml('') + '</div><button class="btn block" id="fsCustom">+ Custom food</button>');
  const panel = $('#sheetPanel');
  panel.oninput = e => { if (e.target.id === 'fsQ') $('#fsList').innerHTML = foodListHtml(e.target.value); };
  panel.onclick = e => { if (e.target.id === 'fsCustom') { customFoodSheet(day); return; } const b = e.target.closest('[data-fs]'); if (!b) return; const f = foodById(s, b.dataset.fs); foodConfirmSheet([{raw: f.name, query: f.name, foodId: f.id, name: f.name, grams: f.portion, ...foodMacros(f, f.portion)}], day); };
}
function foodListHtml(q){
  const s = S(); let list = FOODS.concat(s.customFoods || []);
  if (q) { const nq = normName(q); list = list.filter(f => normName(f.name).includes(nq) || (f.aliases||[]).some(a => normName(a).includes(nq))); const m = matchFood(s, q); if (m && !list.includes(m.food)) list.unshift(m.food); }
  list = list.slice(0, 40);
  if (!list.length) return '<div class="empty">No foods found. Add it as a custom food.</div>';
  return list.map(f => '<button class="li" data-fs="' + f.id + '" style="width:100%;text-align:left"><div class="grow"><b>' + esc(f.name) + '</b><small>' + f.kcal + ' kcal per 100 g · ' + esc(f.portionLabel) + ' ≈ ' + f.portion + ' g</small></div><span class="muted">›</span></button>').join('');
}
function customFoodSheet(day){
  openSheet('<h2>Custom food</h2><div class="field"><label class="f">Name</label><input id="cfName"></div><p class="muted small">Values per 100 g (from the label).</p><div class="grid2"><div class="field"><label class="f">kcal</label><input type="number" id="cfK" inputmode="decimal"></div><div class="field"><label class="f">Protein (g)</label><input type="number" id="cfP" inputmode="decimal"></div><div class="field"><label class="f">Carbs (g)</label><input type="number" id="cfC" inputmode="decimal"></div><div class="field"><label class="f">Fat (g)</label><input type="number" id="cfF" inputmode="decimal"></div><div class="field"><label class="f">Fibre (g)</label><input type="number" id="cfFib" inputmode="decimal"></div><div class="field"><label class="f">Default portion (g)</label><input type="number" id="cfPort" inputmode="decimal" value="100"></div></div><button class="btn pri block" id="cfSave">Save food</button>');
  $('#sheetPanel').onclick = e => { if (e.target.id !== 'cfSave') return; const name = $('#cfName').value.trim(); if (!name) { toast('Enter a name.'); return; } const s = S(); s.customFoods = s.customFoods || []; const f = {id: 'cf' + uid(), name, kcal: +$('#cfK').value || 0, p: +$('#cfP').value || 0, c: +$('#cfC').value || 0, f: +$('#cfF').value || 0, fib: +$('#cfFib').value || 0, portion: +$('#cfPort').value || 100, portionLabel: 'portion', aliases: [], custom: true}; s.customFoods.push(f); save(); foodConfirmSheet([{raw: name, query: name, foodId: f.id, name, grams: f.portion, ...foodMacros(f, f.portion)}], day); };
}
function editFoodSheet(id){
  const s = S(); const f = s.foods.find(x => x.id === id); if (!f) return;
  openSheet('<h2>' + esc(f.name) + '</h2><div class="field"><label class="f">Amount (g / ml)</label><input type="number" id="efG" value="' + f.grams + '" inputmode="decimal"></div><div class="field"><label class="f">Meal</label><div class="seg" id="efMeal">' + ['Breakfast','Lunch','Dinner','Snacks'].map(m => '<button data-m="' + m + '" class="' + ((f.meal||'Snacks')===m?'on':'') + '">' + m + '</button>').join('') + '</div></div><button class="btn block" id="efFav" style="margin-bottom:8px">' + (f.fav ? '★ Favourite' : '☆ Add to favourites') + '</button><div class="row"><button class="btn danger" id="efDel">Delete</button><button class="btn pri block" id="efSave">Save</button></div>');
  let meal = f.meal || 'Snacks';
  $('#sheetPanel').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { meal = b.dataset.m; $$('#efMeal button').forEach(x => x.classList.toggle('on', x.dataset.m === meal)); } else if (b.id === 'efFav') { f.fav = !f.fav; b.textContent = f.fav ? '★ Favourite' : '☆ Add to favourites'; save(); } else if (b.id === 'efDel') { s.foods = s.foods.filter(x => x.id !== id); save(); closeSheet(); renderFuel($('#s-fuel')); } else if (b.id === 'efSave') { const g = +$('#efG').value || f.grams; const k = g / f.grams; f.kcal *= k; f.p *= k; f.c *= k; f.f *= k; f.fib = (f.fib||0) * k; f.grams = g; f.meal = meal; save(); closeSheet(); renderFuel($('#s-fuel')); } };
}
$('#s-fuel').addEventListener('click', async e => {
  const s = S(); const day = FUEL_DAY || dayKey();
  const fd = e.target.closest('[data-fday]'); if (fd) { const n = addDays(day, +fd.dataset.fday); if (n <= dayKey()) FUEL_DAY = n; renderFuel($('#s-fuel')); return; }
  const wt = e.target.closest('[data-water]'); if (wt) { s.water[day] = Math.max(0, (s.water[day] || 0) + (+wt.dataset.water)); save(); renderFuel($('#s-fuel')); return; }
  if (e.target.closest('#foodParse')) { const t = $('#foodText').value.trim(); if (!t) { toast('Type what you ate first.'); return; } foodConfirmSheet(parseFoodText(s, t), day); return; }
  if (e.target.closest('#foodSearch')) { foodSearchSheet(day); return; }
  const q = e.target.closest('[data-quick]'); if (q) { const f = quickFoods(s)[+q.dataset.quick]; s.foods.push(Object.assign({}, f, {id: uid(), date: day, ts: Date.now(), meal: mealForNow(), fav: false})); save(); renderFuel($('#s-fuel')); toast('Added ' + f.name); return; }
  const ml = e.target.closest('[data-meal]'); if (ml) { const m = s.savedMeals.find(x => x.id === ml.dataset.meal); m.items.forEach(it => s.foods.push(Object.assign({}, it, {id: uid(), date: day, ts: Date.now(), meal: mealForNow()}))); save(); renderFuel($('#s-fuel')); toast('Added ' + m.name); return; }
  if (e.target.closest('#manageMeals')) { openSheet('<h2>Saved meals</h2><div class="list">' + s.savedMeals.map(m => '<div class="li"><div class="grow"><b>' + esc(m.name) + '</b><small>' + m.items.map(i => esc(i.name)).join(', ') + '</small></div><button class="muted" data-delmeal="' + m.id + '">✕</button></div>').join('') + '</div>'); $('#sheetPanel').onclick = ev => { const b = ev.target.closest('[data-delmeal]'); if (!b) return; s.savedMeals = s.savedMeals.filter(x => x.id !== b.dataset.delmeal); save(); closeSheet(); renderFuel($('#s-fuel')); }; return; }
  const ef = e.target.closest('[data-editfood]'); if (ef) { editFoodSheet(ef.dataset.editfood); return; }
  const df = e.target.closest('[data-delfood]'); if (df) { s.foods = s.foods.filter(x => x.id !== df.dataset.delfood); save(); renderFuel($('#s-fuel')); return; }
  if (e.target.closest('#saveMealBtn')) { const foods = dayFoods(s, day); openSheet('<h2>Save as meal</h2><div class="field"><label class="f">Meal name</label><input id="smName" placeholder="e.g. Usual breakfast"></div><p class="muted small">' + foods.length + ' items · ' + fmt(sumFoods(foods).kcal) + ' kcal</p><button class="btn pri block" id="smSave">Save meal</button>'); $('#sheetPanel').onclick = ev => { if (ev.target.id !== 'smSave') return; const n = $('#smName').value.trim(); if (!n) { toast('Name the meal.'); return; } s.savedMeals.push({id: uid(), name: n, items: foods.map(f => ({foodId: f.foodId, name: f.name, grams: f.grams, kcal: f.kcal, p: f.p, c: f.c, f: f.f, fib: f.fib}))}); save(); closeSheet(); renderFuel($('#s-fuel')); toast('Meal saved.'); }; return; }
});
