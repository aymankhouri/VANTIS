#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

node - <<'JS'
const fs = require('fs');
const read = f => fs.readFileSync(f, 'utf8');
const siteUrl = process.env.SITE_URL || './';
const htmlUrl = siteUrl.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shell = read('src/shell.html')
  .split('__SITE_URL__').join(htmlUrl)
  .split('__CSS__').join(read('src/style.css'));
const files = ['body.js','exercises.js','foods.js','core.js','parsers.js','game.js','onboarding.js','bodyscreen.js','train.js','fuel.js','science.js','you.js','app.js'];
const js = files.map(f => read('src/' + f)).join('\n');
new Function(js);
const guard = "window.addEventListener('error',function(e){var n=document.getElementById('nojsErr');if(n)n.textContent='Error: '+e.message;});";

fs.rmSync('public', {recursive:true, force:true});
fs.mkdirSync('public/fonts', {recursive:true});
fs.writeFileSync('public/index.html', shell + '<script>' + guard + '<\/script>\n<script>\n' + js + '\n<\/script>\n</body></html>');
for (const f of ['manifest.webmanifest', 'sw.js']) fs.copyFileSync(f, 'public/' + f);
for (const s of [180, 192, 512]) fs.copyFileSync('assets/icon-' + s + '.png', 'public/icon-' + s + '.png');
for (const f of fs.readdirSync('fonts')) {
  if (fs.statSync('fonts/' + f).isFile()) fs.copyFileSync('fonts/' + f, 'public/fonts/' + f);
}
console.log('Built public/ (' + fs.statSync('public/index.html').size + ' bytes of HTML, syntax OK)');
JS
