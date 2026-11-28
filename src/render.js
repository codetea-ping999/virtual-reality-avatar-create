import { normalizeAvatar } from './avatar.js';

function adjust(hex, amount) {
  const channels = [1, 3, 5].map(index => Math.max(0, Math.min(255, parseInt(hex.slice(index, index + 2), 16) + amount)));
  return `#${channels.map(n => n.toString(16).padStart(2, '0')).join('')}`;
}

function backgroundMarkup(background) {
  if (background === 'transparent') return '';
  const backdrop = {
    nebula: ['#171b45', '#342568', '#8e63d7'],
    sunset: ['#603867', '#d5788c', '#fbb985'],
    mint: ['#174a5b', '#348c94', '#96d4bc'],
  }[background];
  return `<rect width="440" height="560" fill="url(#bg)"/>
    <circle cx="352" cy="115" r="130" fill="${backdrop[2]}" opacity=".17"/>
    <circle cx="76" cy="412" r="154" fill="${backdrop[2]}" opacity=".12"/>
    <g fill="#fff" opacity=".7"><circle cx="63" cy="93" r="2"/><circle cx="381" cy="221" r="2"/><circle cx="102" cy="245" r="1.4"/><circle cx="335" cy="50" r="1.2"/></g>
    <path d="M0 442 Q220 365 440 442 V560 H0Z" fill="#fff" opacity=".035"/>`;
}

function backHair(style, base, shade) {
  if (style === 'long') {
    return `<path d="M134 176 Q130 83 218 77 Q317 81 310 187 L329 468 Q301 492 270 469 L258 342 L174 345 L170 474 Q123 490 113 451Z" fill="${shade}" stroke="${adjust(base, -50)}" stroke-width="3"/>
      <path d="M139 260 Q136 372 132 451 M293 242 Q303 388 308 448" stroke="${adjust(base, 24)}" stroke-width="9" opacity=".4" fill="none"/>`;
  }
  if (style === 'bob') {
    return `<path d="M133 169 Q132 88 215 79 Q320 80 310 177 L329 326 Q304 359 275 342 L170 342 Q140 353 112 324Z" fill="${shade}" stroke="${adjust(base, -45)}" stroke-width="3"/>
      <path d="M135 273 Q142 305 121 328 M305 273 Q303 307 323 328" stroke="${base}" stroke-width="13" opacity=".65" fill="none"/>`;
  }
  if (style === 'twintail') {
    return `<path d="M143 154 C75 127 50 192 72 269 Q89 311 59 389 Q124 401 141 326 L175 163Z" fill="${shade}" stroke="${adjust(base, -48)}" stroke-width="3"/>
      <path d="M289 154 C365 120 402 192 376 270 Q355 321 387 389 Q316 405 299 325 L262 167Z" fill="${shade}" stroke="${adjust(base, -48)}" stroke-width="3"/>
      <path d="M92 210 Q109 282 82 365 M356 211 Q338 286 370 365" fill="none" stroke="${adjust(base, 28)}" stroke-width="9" opacity=".4"/>`;
  }
  if (style === 'ponytail') {
    return `<path d="M284 135 Q356 99 369 169 Q390 266 352 369 Q388 397 369 445 Q322 436 310 358 L291 237Z" fill="${shade}" stroke="${adjust(base, -45)}" stroke-width="3"/>
      <path d="M347 181 Q372 260 349 369" stroke="${adjust(base, 25)}" stroke-width="10" opacity=".4" fill="none"/>`;
  }
  return `<path d="M135 178 Q137 88 220 80 Q311 84 309 181 L294 253 L148 244Z" fill="${shade}"/>`;
}

function frontHair(style, color) {
  const light = adjust(color, 25);
  const shadow = adjust(color, -27);
  const crown = `<path d="M134 232 Q100 133 168 101 Q190 70 241 83 Q298 82 315 144 Q319 184 302 227 Q281 200 270 157 Q252 220 209 234 Q218 198 217 179 Q189 226 150 234Z" fill="${color}" stroke="${shadow}" stroke-width="3"/>
    <path d="M154 150 Q190 91 254 109 M281 120 Q302 143 296 171" stroke="${light}" stroke-linecap="round" stroke-width="9" opacity=".58" fill="none"/>
    <path d="M160 169 Q157 202 146 257" fill="none" stroke="${shadow}" stroke-width="14" stroke-linecap="round"/>`;
  if (style === 'short') {
    return `${crown}<path d="M150 160 L135 216 L162 200 L177 240 Q181 196 199 167 Q217 217 254 203 Q278 186 291 170 L310 213 L299 149Z" fill="${color}" stroke="${shadow}" stroke-width="2"/>`;
  }
  if (style === 'bob') {
    return `${crown}<path d="M141 194 Q134 260 149 328 M295 191 Q311 265 295 329" fill="none" stroke="${color}" stroke-width="32" stroke-linecap="round"/>`;
  }
  if (style === 'twintail') {
    return `${crown}<circle cx="139" cy="167" r="15" fill="${shadow}"/><circle cx="302" cy="166" r="15" fill="${shadow}"/>`;
  }
  if (style === 'ponytail') {
    return `${crown}<path d="M279 117 Q317 122 326 158" fill="none" stroke="${shadow}" stroke-width="11" stroke-linecap="round"/>`;
  }
  return `${crown}<path d="M149 213 Q143 305 150 373 M299 206 Q302 301 287 382" fill="none" stroke="${color}" stroke-width="23" stroke-linecap="round"/>
    <path d="M151 268 L154 351 M297 259 L288 357" stroke="${light}" stroke-width="4" opacity=".7" fill="none"/>`;
}

function eye(x, expression, color, wink) {
  if (wink) {
    return `<g><path d="M${x - 27} 269 Q${x} 286 ${x + 27} 265" fill="none" stroke="#4c334e" stroke-width="7" stroke-linecap="round"/><path d="M${x - 19} 278 l-5 7 M${x + 18} 275 l6 7" stroke="#4c334e" stroke-width="3" stroke-linecap="round"/></g>`;
  }
  const height = expression === 'surprised' ? 27 : expression === 'calm' ? 17 : 23;
  return `<g class="avatar-eye" data-eye="${x < 221 ? 'left' : 'right'}">
    <ellipse cx="${x}" cy="271" rx="29" ry="${height}" fill="#fff8fa"/>
    <ellipse cx="${x}" cy="272" rx="17" ry="${height - 3}" fill="${adjust(color, -28)}"/>
    <ellipse cx="${x}" cy="273" rx="11" ry="${height - 6}" fill="${color}"/>
    <ellipse cx="${x}" cy="274" rx="6" ry="${height - 8}" fill="#293252"/>
    <circle cx="${x - 6}" cy="263" r="6" fill="white"/><circle cx="${x + 9}" cy="280" r="2.4" fill="white"/>
    <path d="M${x - 29} 263 Q${x} ${expression === 'calm' ? 252 : 242} ${x + 29} 263" fill="none" stroke="#473148" stroke-width="7" stroke-linecap="round"/>
    <path d="M${x - 30} 261 l-5 -5 M${x + 27} 259 l6 -6" fill="none" stroke="#473148" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}

function clothing(style, color) {
  const dark = adjust(color, -39);
  const bright = adjust(color, 32);
  const body = `<path d="M183 381 Q121 378 81 424 Q43 475 35 560 H405 Q391 453 350 415 Q312 381 255 381Z" fill="${color}" stroke="${dark}" stroke-width="5"/>`;
  if (style === 'hoodie') {
    return `${body}
      <path d="M176 378 Q126 392 139 456 L180 478 L216 430 L258 478 L305 451 Q320 397 267 378 Q242 415 220 423 Q192 411 176 378Z" fill="${dark}" stroke="${bright}" stroke-width="4"/>
      <path d="M181 393 L220 441 L262 391 M219 443 V560" fill="none" stroke="${bright}" stroke-width="3" opacity=".65"/>
      <path d="M199 456 v62 M241 457 v62" stroke="#eee6ff" stroke-width="5" stroke-linecap="round"/><rect x="194" y="511" width="10" height="19" rx="4" fill="${bright}"/><rect x="236" y="511" width="10" height="19" rx="4" fill="${bright}"/>
      <path d="M90 490 Q112 459 135 444 M348 445 Q371 473 381 502" stroke="${bright}" stroke-width="7" opacity=".4" fill="none"/>`;
  }
  if (style === 'jacket') {
    return `${body}<path d="M169 385 L218 438 L264 382 L286 560 H148Z" fill="#f4f0f9"/>
      <path d="M170 385 L220 442 L163 516 L129 420Z M267 385 L221 442 L280 518 L316 417Z" fill="${dark}" stroke="${bright}" stroke-width="3"/>
      <path d="M221 447 L234 466 L223 557 L207 557 L212 466Z" fill="${bright}"/>
      <circle cx="163" cy="520" r="5" fill="${bright}"/><circle cx="279" cy="520" r="5" fill="${bright}"/>`;
  }
  if (style === 'uniform') {
    return `${body}<path d="M171 382 L218 428 L269 382 L309 422 L248 486 L221 464 L191 486 L129 419Z" fill="#f4f0fa" stroke="${dark}" stroke-width="3"/>
      <path d="M144 418 L193 470 M297 417 L248 470" stroke="${bright}" stroke-width="6"/>
      <path d="M218 445 L193 481 L217 509 L240 481Z" fill="${bright}"/><path d="M217 508 L211 560 H226Z" fill="${dark}"/>`;
  }
  return `${body}<path d="M183 379 L181 454 Q218 469 259 454 L256 379Z" fill="${dark}" stroke="${bright}" stroke-width="3"/>
    <path d="M198 387 V445 M215 394 V450 M235 393 V449" fill="none" stroke="${bright}" stroke-width="3" opacity=".28"/>`;
}

function accessoryMarkup(avatar) {
  const parts = [];
  if (avatar.catEars) parts.push(`<path d="M145 148 L121 53 Q167 63 185 115 M264 115 Q288 60 329 53 L307 151" fill="${avatar.hairColor}" stroke="${adjust(avatar.hairColor, -40)}" stroke-width="5" stroke-linejoin="round"/><path d="M148 124 L136 76 Q164 89 171 117 M279 116 Q294 89 314 76 L299 124" fill="#e9abc5"/>`);
  if (avatar.ribbon) parts.push(`<g transform="translate(292 145) rotate(14)"><path d="M0 0 Q-52 -29 -47 7 Q-32 25 0 8 Q34 -28 48 -8 Q55 20 5 10Z" fill="#f5a6c9" stroke="#bb628f" stroke-width="3"/><circle cx="2" cy="4" r="12" fill="#fae7ee"/></g>`);
  if (avatar.glasses) parts.push(`<g fill="none" stroke="#302d4c" stroke-width="6"><rect x="145" y="246" rx="18" width="67" height="52"/><rect x="230" y="246" rx="18" width="67" height="52"/><path d="M212 256 Q221 248 230 256 M145 255 l-17 -5 M296 255 l17 -5"/></g>`);
  if (avatar.headset) parts.push(`<path d="M124 258 Q109 125 216 106 Q325 110 316 254" fill="none" stroke="#283253" stroke-width="13" stroke-linecap="round"/>
    <path d="M123 258 Q114 268 122 311 M316 259 Q325 271 318 308" fill="none" stroke="#92d8fa" stroke-width="10" stroke-linecap="round"/>
    <rect x="104" y="244" rx="15" width="30" height="78" fill="#2e355a" stroke="#93d9fa" stroke-width="5"/><rect x="309" y="244" rx="15" width="30" height="78" fill="#2e355a" stroke="#93d9fa" stroke-width="5"/>
    <path d="M326 311 Q327 346 284 358" stroke="#2e355a" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="282" cy="358" r="8" fill="#8dd8f7"/>`);
  return parts.join('');
}

export function renderAvatar(raw) {
  const a = normalizeAvatar(raw);
  const darkHair = adjust(a.hairColor, -22);
  const skinShadow = adjust(a.skinTone, -30);
  const background = {
    nebula: ['#171b45', '#342568', '#8e63d7'], sunset: ['#603867', '#d5788c', '#fbb985'], mint: ['#174a5b', '#348c94', '#96d4bc'],
  }[a.background] || ['#111', '#333', '#555'];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="560" viewBox="0 0 440 560" role="img" aria-label="2D avatar portrait">
    <style>.mouth-open{display:none}</style>
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${background[0]}"/><stop offset=".56" stop-color="${background[1]}"/><stop offset="1" stop-color="${background[2]}"/></linearGradient>
      <radialGradient id="shine"><stop stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <filter id="shadow" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="9" stdDeviation="12" flood-color="#161030" flood-opacity=".25"/></filter>
    </defs>
    ${backgroundMarkup(a.background)}
    ${a.background === 'transparent' ? '' : '<circle cx="220" cy="263" r="198" fill="url(#shine)"/>'}
    <g filter="url(#shadow)" data-rig="head-back">
      ${backHair(a.hairStyle, a.hairColor, darkHair)}
    </g>
    <g filter="url(#shadow)" data-rig="body">
      ${clothing(a.outfit, a.outfitColor)}
      <path d="M193 349 L190 402 Q218 425 251 401 L247 349" fill="${skinShadow}" stroke="${adjust(skinShadow, -15)}" stroke-width="3"/>
    </g>
    <g filter="url(#shadow)" data-rig="head-front">
      <ellipse cx="146" cy="280" rx="20" ry="30" fill="${skinShadow}"/>
      <ellipse cx="296" cy="280" rx="20" ry="30" fill="${skinShadow}"/>
      <path d="M142 215 Q144 132 222 135 Q304 142 301 218 L296 325 Q279 375 222 389 Q168 377 145 328Z" fill="${a.skinTone}" stroke="${skinShadow}" stroke-width="4"/>
      <ellipse cx="171" cy="317" rx="24" ry="11" fill="#f38fa1" opacity=".32"/><ellipse cx="274" cy="317" rx="24" ry="11" fill="#f38fa1" opacity=".32"/>
      <path d="M169 237 Q187 ${a.expression === 'surprised' ? 222 : 228} 204 235 M239 235 Q257 ${a.expression === 'surprised' ? 222 : 228} 275 237" stroke="${adjust(darkHair, -14)}" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${eye(186, a.expression, a.eyeColor, a.expression === 'wink')}
      ${eye(257, a.expression, a.eyeColor, false)}
      <path d="M222 280 Q213 312 223 314" stroke="${skinShadow}" stroke-width="3.2" opacity=".6" fill="none" stroke-linecap="round"/>
      <g class="mouth-closed">${a.expression === 'calm' ? '<path d="M208 338 Q221 340 234 338" fill="none" stroke="#a65c72" stroke-width="4" stroke-linecap="round"/>' : a.expression === 'surprised' ? '<ellipse cx="221" cy="344" rx="10" ry="13" fill="#ac5e76"/>' : '<path d="M203 336 Q220 358 239 335 Q220 344 203 336" fill="#b96280" stroke="#a35274" stroke-width="2"/><path d="M208 340 Q221 345 233 340" fill="none" stroke="#fff2f3" stroke-width="3"/>'}</g>
      <ellipse class="mouth-open" cx="221" cy="347" rx="13" ry="17" fill="#a84b72"/><path class="mouth-open" d="M213 354 Q220 346 228 354" fill="none" stroke="#f2a3b6" stroke-width="4"/>
      ${frontHair(a.hairStyle, a.hairColor)}
      ${accessoryMarkup(a)}
    </g>
    ${a.background === 'transparent' ? '' : '<path d="M28 29 H83 M28 29 V84 M412 29 H357 M412 29 V84 M28 531 H83 M28 531 V477 M412 531 H357 M412 531 V477" fill="none" stroke="#fff" opacity=".27" stroke-width="2"/>'}
  </svg>`;
}
