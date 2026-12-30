
/* VANTIS body engine: layered anatomical SVG, front/back/side. Structured so a 3D renderer can replace renderBody() later. */
const MUSCLES = {
  neck:{name:'Neck',views:['front','side']}, traps:{name:'Trapezius',views:['front','back']},
  front_delts:{name:'Front delts',views:['front','side']}, side_delts:{name:'Side delts',views:['front','back','side']}, rear_delts:{name:'Rear delts',views:['back']},
  chest:{name:'Chest',views:['front','side']}, serratus:{name:'Serratus',views:['front','side']},
  biceps:{name:'Biceps',views:['front','side']}, triceps:{name:'Triceps',views:['back','side']}, forearms:{name:'Forearms',views:['front','back','side']},
  abs:{name:'Abdominals',views:['front','side']}, obliques:{name:'Obliques',views:['front','side']},
  upper_back:{name:'Upper back',views:['back']}, lats:{name:'Lats',views:['back','side']}, lower_back:{name:'Lower back',views:['back']},
  hip_flexors:{name:'Hip flexors',views:['front']}, adductors:{name:'Adductors',views:['front']},
  quads:{name:'Quadriceps',views:['front','side']}, hamstrings:{name:'Hamstrings',views:['back','side']}, glutes:{name:'Glutes',views:['back','side']},
  calves:{name:'Calves',views:['front','back','side']}, tibialis:{name:'Tibialis',views:['front','side']}
};
const MUSCLE_IDS = Object.keys(MUSCLES);

/* shape helper: mirrored pair */
function mir(d){ return d; }
function P(m, d, side){ return '<path class="mu" data-m="'+m+'" d="'+d+'"/>'; }
function fib(d){ return '<path class="fib" d="'+d+'"/>'; }

function bodyDefs(){
  return '<defs>'+
  '<linearGradient id="skin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0e1726"/><stop offset=".35" stop-color="#22324a"/><stop offset=".6" stop-color="#1c2a40"/><stop offset="1" stop-color="#0a111d"/></linearGradient>'+
  '<linearGradient id="mus" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a5070"/><stop offset=".5" stop-color="#283a55"/><stop offset="1" stop-color="#1a2840"/></linearGradient>'+
  '<radialGradient id="halo" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#19d3ff" stop-opacity=".16"/><stop offset=".7" stop-color="#19d3ff" stop-opacity=".03"/><stop offset="1" stop-color="#19d3ff" stop-opacity="0"/></radialGradient>'+
  '<linearGradient id="scan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ff0ff" stop-opacity="0"/><stop offset=".5" stop-color="#3ff0ff" stop-opacity=".55"/><stop offset="1" stop-color="#3ff0ff" stop-opacity="0"/></linearGradient>'+
  '<filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
  '<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>'+
  '</defs>';
}

const SIL_FRONT = 'M150 12 C166 12 176 25 176 43 C176 57 171 67 164 72 L163 84 C170 89 184 91 198 94 C216 97 232 104 237 117 C241 128 240 142 237 156 L232 190 C229 208 227 226 229 244 C230 256 227 265 221 266 C215 266 212 258 213 248 C215 232 216 214 215 198 C214 184 213 172 211 162 C207 176 205 192 204 208 C203 224 201 236 200 248 C200 256 202 264 204 274 C207 292 206 310 203 326 C201 336 200 344 201 352 C204 372 203 396 200 420 C198 440 196 456 197 468 C198 474 204 478 202 481 C198 484 184 484 177 481 C173 479 174 473 175 466 C176 444 174 414 172 392 C170 372 167 352 164 334 C161 322 158 312 154 304 L150 298 L146 304 C142 312 139 322 136 334 C133 352 130 372 128 392 C126 414 124 444 125 466 C126 473 127 479 123 481 C116 484 102 484 98 481 C96 478 102 474 103 468 C104 456 102 440 100 420 C97 396 96 372 99 352 C100 344 99 336 97 326 C94 310 93 292 96 274 C98 264 100 256 100 248 C99 236 97 224 96 208 C95 192 93 176 89 162 C87 172 86 184 85 198 C84 214 85 232 87 248 C88 258 85 266 79 266 C73 265 70 256 71 244 C73 226 71 208 68 190 L63 156 C60 142 59 128 63 117 C68 104 84 97 102 94 C116 91 130 89 137 84 L136 72 C129 67 124 57 124 43 C124 25 134 12 150 12 Z';
function frontMuscles(){
  let s='';
  s+=P('neck','M139 71 C143 79 147 83 150 85 C153 83 157 79 161 71 L163 85 C156 90 144 90 137 85 Z');
  s+=P('traps','M136 83 C126 88 112 92 101 95 C112 99 126 97 138 90 Z');
  s+=P('traps','M164 83 C174 88 188 92 199 95 C188 99 174 97 162 90 Z');
  s+=P('side_delts','M88 98 C74 100 64 108 63 121 C62 132 66 142 73 143 C79 136 82 122 91 110 C94 105 93 99 88 98 Z');
  s+=P('side_delts','M212 98 C226 100 236 108 237 121 C238 132 234 142 227 143 C221 136 218 122 209 110 C206 105 207 99 212 98 Z');
  s+=P('front_delts','M95 99 C104 97 111 102 112 112 C112 124 106 136 96 142 C88 146 80 141 80 132 C80 120 86 104 95 99 Z');
  s+=P('front_delts','M205 99 C196 97 189 102 188 112 C188 124 194 136 204 142 C212 146 220 141 220 132 C220 120 214 104 205 99 Z');
  s+=P('chest','M147 105 C134 100 118 101 109 110 C104 121 106 136 114 144 C124 151 139 150 147 144 C148 132 148 116 147 105 Z');
  s+=P('chest','M153 105 C166 100 182 101 191 110 C196 121 194 136 186 144 C176 151 161 150 153 144 C152 132 152 116 153 105 Z');
  s+=fib('M111 118 C124 114 136 117 146 122 M110 130 C124 127 136 130 146 134');
  s+=fib('M189 118 C176 114 164 117 154 122 M190 130 C176 127 164 130 154 134');
  s+=P('serratus','M107 148 L119 153 L117 161 L105 157 Z M105 160 L117 165 L115 173 L103 169 Z M104 172 L115 177 L114 184 L103 180 Z');
  s+=P('serratus','M193 148 L181 153 L183 161 L195 157 Z M195 160 L183 165 L185 173 L197 169 Z M196 172 L185 177 L186 184 L197 180 Z');
  s+=P('biceps','M73 145 C81 143 87 150 87 162 C87 176 83 188 76 192 C69 192 66 182 66 169 C66 156 68 148 73 145 Z');
  s+=P('biceps','M227 145 C219 143 213 150 213 162 C213 176 217 188 224 192 C231 192 234 182 234 169 C234 156 232 148 227 145 Z');
  s+=fib('M77 150 C78 164 77 178 75 188 M223 150 C222 164 223 178 225 188');
  s+=P('forearms','M71 197 C80 194 85 201 85 213 C85 228 82 244 78 256 C71 258 68 249 68 235 C68 219 68 206 71 197 Z');
  s+=P('forearms','M229 197 C220 194 215 201 215 213 C215 228 218 244 222 256 C229 258 232 249 232 235 C232 219 232 206 229 197 Z');
  s+=fib('M76 202 C77 220 76 238 74 252 M224 202 C223 220 224 238 226 252');
  s+=P('abs','M133 152 L167 152 C169 172 169 202 165 226 C161 237 139 237 135 226 C131 202 131 172 133 152 Z');
  s+=fib('M150 154 L150 233 M134 168 L166 168 M133 186 L167 186 M134 204 L166 204 M137 220 L163 220');
  s+=P('obliques','M121 156 C127 154 131 158 131 168 L130 222 C126 233 117 236 111 229 C105 212 106 178 112 164 C114 159 117 157 121 156 Z');
  s+=P('obliques','M179 156 C173 154 169 158 169 168 L170 222 C174 233 183 236 189 229 C195 212 194 178 188 164 C186 159 183 157 179 156 Z');
  s+=fib('M112 176 L129 172 M111 192 L129 190 M179 156 M171 172 L188 176 M171 190 L189 192');
  s+=P('hip_flexors','M122 236 C132 233 141 238 143 248 L137 272 C128 274 119 267 117 256 C116 247 118 239 122 236 Z');
  s+=P('hip_flexors','M178 236 C168 233 159 238 157 248 L163 272 C172 274 181 267 183 256 C184 247 182 239 178 236 Z');
  s+=P('adductors','M143 262 C148 259 150 266 150 282 L148 320 C144 324 140 317 139 300 C138 284 139 270 143 262 Z');
  s+=P('adductors','M157 262 C152 259 150 266 150 282 L152 320 C156 324 160 317 161 300 C162 284 161 270 157 262 Z');
  s+=P('quads','M104 262 C116 253 134 256 140 267 C143 290 141 322 134 345 C128 357 111 357 105 344 C99 320 98 288 104 262 Z');
  s+=P('quads','M196 262 C184 253 166 256 160 267 C157 290 159 322 166 345 C172 357 189 357 195 344 C201 320 202 288 196 262 Z');
  s+=fib('M121 268 C118 298 118 326 121 346 M132 270 C134 296 133 320 130 340 M110 276 C107 300 108 322 112 338');
  s+=fib('M179 268 C182 298 182 326 179 346 M168 270 C166 296 167 320 170 340 M190 276 C193 300 192 322 188 338');
  s+=P('tibialis','M113 366 C119 364 123 369 123 379 L120 442 C118 449 112 449 110 441 C108 414 108 388 113 366 Z');
  s+=P('tibialis','M187 366 C181 364 177 369 177 379 L180 442 C182 449 188 449 190 441 C192 414 192 388 187 366 Z');
  s+=P('calves','M101 364 C107 362 111 366 111 376 L108 416 C104 422 98 417 97 404 C96 388 97 372 101 364 Z');
  s+=P('calves','M199 364 C193 362 189 366 189 376 L192 416 C196 422 202 417 203 404 C204 388 203 372 199 364 Z');
  return s;
}
function backMuscles(){
  let s='';
  s+=P('traps','M150 72 C144 82 136 87 124 91 C112 95 104 99 99 104 C112 111 128 124 140 141 C146 151 154 151 160 141 C172 124 188 111 201 104 C196 99 188 95 176 91 C164 87 156 82 150 72 Z');
  s+=fib('M150 80 L150 146 M124 100 C134 108 142 118 147 128 M176 100 C166 108 158 118 153 128');
  s+=P('side_delts','M88 98 C74 100 64 108 63 121 C62 132 66 142 73 143 C79 136 82 122 91 110 C94 105 93 99 88 98 Z');
  s+=P('side_delts','M212 98 C226 100 236 108 237 121 C238 132 234 142 227 143 C221 136 218 122 209 110 C206 105 207 99 212 98 Z');
  s+=P('rear_delts','M94 101 C104 99 112 106 112 116 C112 127 103 138 93 142 C84 144 78 139 78 131 C78 119 85 105 94 101 Z');
  s+=P('rear_delts','M206 101 C196 99 188 106 188 116 C188 127 197 138 207 142 C216 144 222 139 222 131 C222 119 215 105 206 101 Z');
  s+=P('upper_back','M112 112 C124 118 136 130 142 142 L142 168 C130 166 117 157 110 146 C105 134 106 120 112 112 Z');
  s+=P('upper_back','M188 112 C176 118 164 130 158 142 L158 168 C170 166 183 157 190 146 C195 134 194 120 188 112 Z');
  s+=fib('M116 124 L138 150 M184 124 L162 150');
  s+=P('lats','M107 150 C118 160 132 168 142 171 L142 216 C135 226 123 227 113 218 C103 204 100 176 107 150 Z');
  s+=P('lats','M193 150 C182 160 168 168 158 171 L158 216 C165 226 177 227 187 218 C197 204 200 176 193 150 Z');
  s+=fib('M113 166 C122 184 130 198 140 207 M119 160 C126 176 133 188 141 196 M187 166 C178 184 170 198 160 207 M181 160 C174 176 167 188 159 196');
  s+=P('lower_back','M143 176 L157 176 L159 228 C155 233 145 233 141 228 Z');
  s+=fib('M150 178 L150 230');
  s+=P('triceps','M73 145 C81 143 87 150 87 162 C87 176 83 188 76 192 C69 192 66 182 66 169 C66 156 68 148 73 145 Z');
  s+=P('triceps','M227 145 C219 143 213 150 213 162 C213 176 217 188 224 192 C231 192 234 182 234 169 C234 156 232 148 227 145 Z');
  s+=fib('M76 150 L76 188 M72 160 C74 170 74 180 73 186 M224 150 L224 188');
  s+=P('forearms','M71 197 C80 194 85 201 85 213 C85 228 82 244 78 256 C71 258 68 249 68 235 C68 219 68 206 71 197 Z');
  s+=P('forearms','M229 197 C220 194 215 201 215 213 C215 228 218 244 222 256 C229 258 232 249 232 235 C232 219 232 206 229 197 Z');
  s+=P('glutes','M104 232 C118 223 140 226 148 236 L148 271 C140 283 117 285 106 274 C98 262 98 242 104 232 Z');
  s+=P('glutes','M196 232 C182 223 160 226 152 236 L152 271 C160 283 183 285 194 274 C202 262 202 242 196 232 Z');
  s+=fib('M108 244 C120 240 134 244 144 252 M192 244 C180 240 166 244 156 252');
  s+=P('hamstrings','M106 283 C118 278 136 280 142 288 C143 310 140 331 134 346 C128 355 112 355 106 344 C100 326 100 300 106 283 Z');
  s+=P('hamstrings','M194 283 C182 278 164 280 158 288 C157 310 160 331 166 346 C172 355 188 355 194 344 C200 326 200 300 194 283 Z');
  s+=fib('M124 286 L124 346 M176 286 L176 346');
  s+=P('calves','M104 362 C114 356 128 358 132 368 C134 384 130 405 124 419 C118 425 108 423 104 412 C98 396 98 376 104 362 Z');
  s+=P('calves','M196 362 C186 356 172 358 168 368 C166 384 170 405 176 419 C182 425 192 423 196 412 C202 396 202 376 196 362 Z');
  s+=fib('M118 366 L118 416 M182 366 L182 416');
  return s;
}
const SIL_SIDE = 'M148 12 C164 12 176 25 177 42 C178 50 180 54 182 57 C180 59 178 60 177 62 C176 66 174 69 171 72 C174 76 176 80 174 84 L170 88 C176 92 184 96 189 103 C197 112 199 126 197 140 C195 160 193 180 195 200 C197 214 201 224 201 236 C201 246 197 252 191 252 C187 250 187 242 187 234 C185 222 182 214 180 204 C178 214 180 226 182 238 C186 256 188 270 186 286 C184 300 182 312 182 326 C184 340 186 352 184 366 C182 390 178 412 176 434 C174 450 174 462 178 470 C184 474 194 476 198 480 C198 484 188 484 174 482 C164 481 158 478 158 472 C158 450 158 420 156 396 C154 376 150 356 148 338 C146 322 144 306 144 292 C140 306 138 322 138 338 C138 360 138 380 138 400 C138 424 138 448 138 468 C138 476 134 480 126 480 C116 480 110 478 112 472 C116 466 120 460 122 452 C122 430 120 406 120 386 C120 364 122 344 124 326 C124 310 122 296 120 282 C116 262 116 244 120 226 C122 210 120 196 116 182 C110 164 106 146 108 128 C110 112 118 100 130 94 C136 90 138 86 136 80 C130 74 124 64 124 48 C124 28 132 12 148 12 Z';
function sideMuscles(){
  let s='';
  s+=P('neck','M138 74 C144 82 152 86 162 86 L168 90 C158 96 144 94 136 86 Z');
  s+=P('side_delts','M148 100 C162 98 174 106 176 120 C176 132 168 142 156 144 C144 144 136 134 136 122 C136 110 140 102 148 100 Z');
  s+=P('front_delts','M164 104 C172 106 176 114 176 124 C174 134 168 140 162 140 C166 128 166 114 164 104 Z');
  s+=P('chest','M166 112 C178 114 186 124 186 136 C186 146 178 152 168 150 C162 142 162 122 166 112 Z');
  s+=P('serratus','M158 150 L168 154 L166 162 L156 158 Z M156 162 L166 166 L164 174 L154 170 Z');
  s+=P('biceps','M158 146 C168 146 174 154 174 166 C174 178 168 188 160 190 C154 188 152 176 152 164 C152 154 154 148 158 146 Z');
  s+=P('triceps','M138 144 C148 142 154 148 152 160 C152 174 148 186 142 190 C134 188 132 176 132 164 C132 152 134 146 138 144 Z');
  s+=P('forearms','M174 196 C184 194 190 202 190 214 C190 228 190 240 188 248 C182 250 178 244 176 232 C174 220 172 206 174 196 Z');
  s+=P('lats','M122 140 C132 146 138 156 138 170 C138 186 132 200 124 206 C118 196 116 170 118 152 Z');
  s+=P('abs','M162 156 C170 156 174 164 174 180 C174 200 172 220 168 232 C162 234 158 228 158 214 L158 170 C158 160 158 156 162 156 Z');
  s+=fib('M160 176 L172 176 M159 194 L172 194 M160 212 L170 212');
  s+=P('obliques','M140 160 C150 158 156 164 156 176 L156 222 C152 230 144 232 138 226 C134 210 134 180 140 160 Z');
  s+=P('glutes','M120 226 C130 220 140 224 142 236 C144 250 138 264 128 268 C118 268 114 256 116 242 C116 234 118 228 120 226 Z');
  s+=P('quads','M148 262 C164 256 180 264 182 282 C184 304 180 326 174 342 C166 350 152 348 146 338 C140 316 140 284 148 262 Z');
  s+=fib('M164 270 C166 296 164 320 162 340');
  s+=P('hamstrings','M124 270 C134 266 144 272 146 286 C146 308 144 328 138 342 C130 348 122 342 120 330 C118 310 118 288 124 270 Z');
  s+=P('tibialis','M164 366 C170 364 174 370 174 380 L170 440 C168 446 162 446 160 440 C160 414 160 388 164 366 Z');
  s+=P('calves','M126 362 C136 356 146 362 148 374 C148 392 144 408 138 420 C130 424 124 418 122 406 C120 390 120 374 126 362 Z');
  return s;
}

/* physique params: gentle scaling from measurements. All factors clamped. */
function physiqueFactors(p){
  p = p || {};
  const h = p.height || 175, w = p.weight || 75;
  const bmi = w / Math.pow(h/100, 2);
  const bf = p.bf != null ? p.bf : null;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const m = p.meas || {};
  const ref = {shoulder: h*0.259, chest: h*0.57, waist: h*0.47, arm: h*0.19, thigh: h*0.315, calf: h*0.21};
  const f = {};
  f.torso = m.shoulder ? m.shoulder/ref.shoulder : 1 + (bmi-23)*0.006;
  f.chest = m.chest ? m.chest/ref.chest : 1 + (bmi-23)*0.008;
  f.waist = m.waist ? m.waist/ref.waist : (bf!=null ? 1 + (bf-15)*0.012 : 1 + (bmi-23)*0.014);
  f.arm = m.arm ? m.arm/ref.arm : 1 + (bmi-23)*0.008;
  f.thigh = m.thigh ? m.thigh/ref.thigh : 1 + (bmi-23)*0.008;
  f.calf = m.calf ? m.calf/ref.calf : 1 + (bmi-23)*0.006;
  for (const k in f) f[k]=clamp(f[k],0.84,1.22);
  // development: subtle extra size from long-term training level (0..1)
  f.dev = clamp(p.dev||0,0,1);
  return f;
}

/* opts: view front|back|side, mode recovery|activation|development|pump, data:{fatigue:{m:0..1}, activation:{m:'primary'|'secondary'}, dev:{m:0..1}, pump:{m:0..1}}, physique, selected, id prefix */
function renderBody(opts){
  const view = opts.view || 'front';
  const f = physiqueFactors(opts.physique);
  const sil = view==='side' ? SIL_SIDE : SIL_FRONT;
  const mus = view==='front' ? frontMuscles() : view==='back' ? backMuscles() : sideMuscles();
  const cx = 150;
  const torsoS = (f.torso*0.5 + f.chest*0.3 + f.waist*0.2) * (1 + f.dev*0.03);
  // Build with group transforms: torso/arms scaled around centre, legs separately
  const armS = f.arm * (1 + f.dev*0.03);
  let svg = '<svg class="bodysvg" viewBox="0 0 300 500" xmlns="http://www.w3.org/2000/svg" data-view="'+view+'">'+bodyDefs();
  svg += '<ellipse cx="150" cy="250" rx="140" ry="240" fill="url(#halo)"/>';
  svg += '<g class="rings" opacity=".5"><ellipse cx="150" cy="486" rx="92" ry="9" fill="none" stroke="#3ff0ff" stroke-opacity=".35"/><ellipse cx="150" cy="486" rx="120" ry="12" fill="none" stroke="#3ff0ff" stroke-opacity=".12" stroke-dasharray="3 6"/></g>';
  svg += '<g class="scanline"><rect x="40" y="0" width="220" height="26" fill="url(#scan)" opacity=".35"/></g>';
  svg += '<g class="fig" transform="translate('+cx+' 0) scale('+torsoS.toFixed(3)+' 1) translate('+(-cx)+' 0)">';
  svg += '<path class="sil" d="'+sil+'"/>';
  svg += '<g class="muscles" data-mode="'+(opts.mode||'recovery')+'">'+mus+'</g>';
  svg += '</g>';
  // measurement guides
  svg += '</svg>';
  return svg;
}
