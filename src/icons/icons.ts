/**
 * Paper-cutout engravings, one per project, drawn in SVG (512×512).
 * Ink lines and hatching on white paper; an SVG filter adds the scissor-cut paper margin.
 * They are rendered to canvas textures for the 3D scene and inlined in the plain version.
 */
import type { IconId } from '../data/projects'

export const PAPER = '#f3f2ec'
export const INK = '#121212'

const DEFS = `
<style>
  .o{fill:${PAPER};stroke:${INK};stroke-width:9;stroke-linejoin:round;stroke-linecap:round}
  .p{fill:${PAPER}}
  .l{fill:none;stroke:${INK};stroke-width:6;stroke-linejoin:round;stroke-linecap:round}
  .t{fill:none;stroke:${INK};stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round}
  .k{fill:${INK}}
  .h{fill:url(#h)}
  .x{fill:url(#x)}
  .s{font-family:'Times New Roman',Georgia,serif;font-weight:bold;fill:${INK}}
  .m{font-family:'Courier New',Courier,monospace;font-weight:bold;fill:${INK}}
</style>
<defs>
  <pattern id="h" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
    <rect width="11" height="11" fill="${PAPER}"/><line x1="0" y1="0" x2="0" y2="11" stroke="${INK}" stroke-width="3"/>
  </pattern>
  <pattern id="x" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="10" height="10" fill="${PAPER}"/>
    <line x1="0" y1="0" x2="0" y2="10" stroke="${INK}" stroke-width="3.4"/>
    <line x1="0" y1="0" x2="10" y2="0" stroke="${INK}" stroke-width="3.4"/>
  </pattern>
  <filter id="paper" x="-15%" y="-15%" width="130%" height="130%">
    <feMorphology in="SourceAlpha" operator="dilate" radius="12" result="cut"/>
    <feFlood flood-color="${PAPER}"/>
    <feComposite in2="cut" operator="in" result="sheet"/>
    <feMorphology in="SourceAlpha" operator="dilate" radius="14" result="cut2"/>
    <feFlood flood-color="#5a5a5a"/>
    <feComposite in2="cut2" operator="in" result="edge"/>
    <feMerge><feMergeNode in="edge"/><feMergeNode in="sheet"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
</defs>`

const wrap = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${DEFS}<g filter="url(#paper)">${body}</g></svg>`

const P = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
const polar = (cx: number, cy: number, r: number, deg: number): [number, number] => [
  cx + r * Math.cos((deg * Math.PI) / 180),
  cy + r * Math.sin((deg * Math.PI) / 180),
]
const poly = (pts: [number, number][]) => 'M' + pts.map(([x, y]) => P(x, y)).join(' L') + ' Z'
const ngon = (cx: number, cy: number, r: number, n: number, rot: number) =>
  Array.from({ length: n }, (_, i) => polar(cx, cy, r, rot + (360 / n) * i))

// ───────────────────────────── drawings ─────────────────────────────

function ball() {
  const c = 256
  const center = ngon(c, c, 60, 5, -90)
  const seams = ngon(c, c, 112, 5, -90)
  const outer = Array.from({ length: 5 }, (_, i) => ngon(...polar(c, c, 192, -90 + 36 + 72 * i), 50, 5, -90 + 36 + 72 * i + 180))
  const nearest = (p: [number, number], pts: [number, number][]) =>
    pts.reduce((a, b) => (Math.hypot(b[0] - p[0], b[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? b : a))
  let lines = ''
  seams.forEach((s, i) => {
    lines += `<path class="l" d="M${P(...center[i])} L${P(...s)}"/>`
    for (const j of [i, (i + 4) % 5]) lines += `<path class="l" d="M${P(...s)} L${P(...nearest(s, outer[j]))}"/>`
  })
  return `
  <clipPath id="cb"><circle cx="256" cy="256" r="180"/></clipPath>
  <circle class="o" cx="256" cy="256" r="180"/>
  <g clip-path="url(#cb)">
    <circle class="h" cx="256" cy="256" r="180"/>
    <circle class="p" cx="222" cy="214" r="172"/>
    ${outer.map((o) => `<path class="k" d="${poly(o)}"/>`).join('')}
    ${lines}
  </g>
  <path class="k" d="${poly(center)}"/>
  <path class="t" d="M150 150 Q170 120 205 104" stroke-width="7" stroke="${PAPER}"/>
  <circle cx="256" cy="256" r="180" fill="none" stroke="${INK}" stroke-width="10"/>`
}

function goal() {
  let net = ''
  for (let x = 140; x <= 380; x += 30) net += `<path class="t" d="M${x} 160 L${x + (x - 256) * 0.12} 392"/>`
  for (let y = 185; y <= 395; y += 28) net += `<path class="t" d="M118 ${y} L394 ${y}"/>`
  return `
  <path class="p" d="M92 140 H420 V412 H92 Z"/>
  <clipPath id="cg"><path d="M110 150 H402 V404 H110 Z"/></clipPath>
  <g clip-path="url(#cg)">${net}<path class="h" d="M110 150 H402 L372 186 H140 Z" opacity="0.9"/></g>
  <path class="l" d="M140 186 H372 M140 186 L110 150 M372 186 L402 150 M140 186 V404 M372 186 V404"/>
  <rect class="o" x="94" y="132" width="324" height="22" rx="4"/>
  <rect class="o" x="94" y="132" width="22" height="290" rx="4"/>
  <rect class="o" x="396" y="132" width="22" height="290" rx="4"/>
  <path class="o" d="M50 420 Q256 404 462 420 L462 446 Q256 436 50 446 Z"/>
  <path class="t" d="M80 420 l6 -16 l4 16 M150 416 l5 -14 l5 14 M330 416 l6 -15 l3 15 M430 420 l5 -14 l5 14"/>
  <circle class="o" cx="318" cy="380" r="36"/>
  <path class="k" d="${poly(ngon(318, 380, 13, 5, -90))}"/>
  <path class="t" d="M318 367 V346 M330 384 L350 392 M306 384 L286 392 M326 391 L334 412 M310 391 L302 412"/>
  <path class="t" d="M262 330 q-20 -6 -36 -2 M270 352 q-24 -4 -40 4"/>`
}

function kettlebell() {
  return `
  <path d="M176 210 C150 0 362 0 336 210" fill="none" stroke="${INK}" stroke-width="54" stroke-linecap="round"/>
  <path d="M176 210 C150 0 362 0 336 210" fill="none" stroke="${PAPER}" stroke-width="34" stroke-linecap="round"/>
  <path class="h" d="M300 70 C330 90 340 140 338 190 L322 190 C324 140 318 100 300 70 Z"/>
  <path class="t" d="M196 110 C214 72 250 62 284 68"/>
  <clipPath id="ck"><path d="M60 100 H452 V440 H60 Z"/></clipPath>
  <g clip-path="url(#ck)">
    <circle class="o" cx="256" cy="318" r="150"/>
    <path class="h" d="M330 170 A160 160 0 0 1 300 466 A190 190 0 0 0 330 170 Z"/>
    <path class="h" d="M372 200 A160 160 0 0 1 380 420 L350 440 A175 175 0 0 0 372 200 Z"/>
  </g>
  <path class="o" d="M120 432 H392 Q400 458 380 462 H132 Q112 458 120 432 Z"/>
  <path class="t" d="M170 230 Q150 270 156 320" stroke="${PAPER}" stroke-width="12"/>
  <path class="t" d="M168 236 Q146 280 154 330"/>
  <ellipse class="o" cx="256" cy="322" rx="78" ry="44"/>
  <text class="s" x="256" y="340" font-size="50" text-anchor="middle">16 KG</text>`
}

function newspaper() {
  let col = ''
  for (let i = 0; i < 9; i++) {
    const y = 300 + i * 15
    col += `<path class="t" d="M96 ${y} H${i % 4 === 3 ? 180 : 236}"/>`
    col += `<path class="t" d="M276 ${y} H${i % 3 === 2 ? 350 : 416}"/>`
  }
  return `<g transform="rotate(-5 256 256)">
  <path class="o" d="M70 62 H442 V448 H70 Z"/>
  <path class="h" d="M70 62 L442 62 L442 74 L70 74 Z"/>
  <text class="s" x="256" y="150" font-size="92" text-anchor="middle" letter-spacing="6">NEWS</text>
  <path class="l" d="M92 166 H420 M92 176 H420"/>
  <text class="m" x="96" y="200" font-size="17">EXTRA · MATCHDAY · EXTRA</text>
  <text class="m" x="416" y="200" font-size="17" text-anchor="end">No. 1648</text>
  <path d="M96 218 H416" stroke="${INK}" stroke-width="14"/>
  <path d="M96 240 H330" stroke="${INK}" stroke-width="10"/>
  <rect x="96" y="256" width="140" height="30" class="x"/>
  <rect x="96" y="256" width="140" height="30" fill="none" stroke="${INK}" stroke-width="3"/>
  <path d="M276 266 H416 M276 282 H380" stroke="${INK}" stroke-width="7"/>
  ${col}
  <path class="t" d="M256 210 V440" stroke-dasharray="6 8"/>
  </g>`
}

function typewriter() {
  let keys = ''
  for (let i = 0; i < 9; i++) keys += `<circle class="o" cx="${128 + i * 32}" cy="312" r="13" stroke-width="5"/>`
  for (let i = 0; i < 10; i++) keys += `<circle class="o" cx="${110 + i * 32}" cy="348" r="13" stroke-width="5"/>`
  return `
  <path class="o" d="M178 36 H334 V196 H178 Z"/>
  <text class="m" x="190" y="68" font-size="19">&gt; plan</text>
  <text class="m" x="190" y="94" font-size="19">&gt; build</text>
  <text class="m" x="190" y="120" font-size="19">&gt; verify</text>
  <path class="t" d="M190 146 H300 M190 166 H262"/>
  <rect x="268" y="154" width="12" height="20" class="k"/>
  <circle class="o" cx="92" cy="200" r="24"/>
  <circle class="o" cx="420" cy="200" r="24"/>
  <rect class="o" x="104" y="182" width="304" height="36" rx="16"/>
  <path class="h" d="M112 204 H400 V214 H112 Z"/>
  <path class="o" d="M126 222 H386 L452 412 Q452 430 434 430 H78 Q60 430 60 412 Z"/>
  <path class="l" d="M200 222 Q256 290 312 222"/>
  <path class="t" d="M216 226 L250 262 M236 226 L256 262 M276 226 L262 262 M296 226 L260 262"/>
  ${keys}
  <rect class="o" x="160" y="374" width="192" height="22" rx="10" stroke-width="5"/>
  <path class="h" d="M72 404 H440 Q446 420 434 424 H78 Q66 420 72 404 Z"/>`
}

function manicule() {
  return `
  <path class="o" d="M300 60 H462 Q474 60 474 72 V160 Q474 172 462 172 H408 L384 206 L376 172 H300 Q288 172 288 160 V72 Q288 60 300 60 Z"/>
  <text class="s" x="381" y="148" font-size="92" text-anchor="middle">?</text>
  <path class="o" d="M40 222 L128 208 L134 340 L46 352 Z"/>
  <path class="h" d="M40 222 L70 218 L76 348 L46 352 Z"/>
  <path class="l" d="M40 222 l-10 14 l10 14 l-10 14 l10 14 l-10 14 l10 14 l-10 14 l10 14"/>
  <path class="o" d="M126 214 Q190 196 252 214 L262 330 Q196 352 134 338 Z"/>
  <rect class="o" x="238" y="212" width="214" height="44" rx="22"/>
  <path class="t" d="M420 220 Q440 234 420 248"/>
  <path class="t" d="M300 220 v8 M330 220 v8 M300 248 v-6"/>
  <rect class="o" x="226" y="254" width="76" height="30" rx="15"/>
  <rect class="o" x="222" y="282" width="70" height="28" rx="14"/>
  <rect class="o" x="216" y="308" width="62" height="27" rx="13"/>
  <path class="h" d="M150 300 Q200 320 240 312 L244 330 Q196 346 136 336 Z"/>
  <path class="o" d="M150 214 Q200 180 270 196 Q292 204 286 222 Q276 236 248 232 Q210 228 176 238 Z"/>
  <path class="t" d="M200 206 Q220 200 240 204"/>`
}

function gnome() {
  let beard = ''
  for (let i = 0; i < 6; i++) beard += `<path class="t" d="M${170 + i * 34} 300 Q${160 + i * 36} 370 ${200 + i * 22} ${430 - Math.abs(i - 2.5) * 14}"/>`
  return `
  <path class="o" d="M134 276 Q140 330 186 390 Q230 452 256 474 Q284 452 326 390 Q372 330 378 276 Z"/>
  ${beard}
  <path class="o" d="M140 262 Q200 150 286 56 Q330 70 382 54 Q336 92 332 120 Q352 190 374 262 Z"/>
  <path class="h" d="M300 110 Q336 180 350 262 L374 262 Q352 190 332 120 Z"/>
  <path class="t" d="M200 200 Q260 186 330 196 M176 236 Q260 222 352 232"/>
  <ellipse class="o" cx="256" cy="266" rx="140" ry="24"/>
  <path class="l" d="M166 292 q18 -12 36 -2 M310 290 q18 -10 36 2"/>
  <circle class="k" cx="186" cy="306" r="8"/>
  <circle class="k" cx="326" cy="306" r="8"/>
  <path class="o" d="M150 386 Q190 352 256 372 Q322 352 362 386 Q330 404 256 392 Q182 404 150 386 Z"/>
  <circle class="o" cx="256" cy="338" r="56"/>
  <path class="h" d="M292 300 A56 56 0 0 1 252 394 A64 64 0 0 0 292 300 Z"/>
  <path class="t" d="M226 312 Q234 300 250 298" stroke="${PAPER}" stroke-width="9"/>`
}

function ear() {
  return `
  <path class="o" d="M206 116 C228 44 384 34 414 150 C432 222 384 270 364 318 C348 358 362 420 304 450 C258 474 214 444 228 402 C236 374 268 362 262 332 C252 292 198 302 188 250 C178 200 192 158 206 116 Z"/>
  <path class="l" d="M236 134 C258 84 362 84 376 160 C386 214 346 244 326 284"/>
  <path class="l" d="M262 176 C300 148 338 172 324 214 C312 250 288 252 284 292"/>
  <path class="x" d="M272 300 C298 286 326 304 312 336 C298 362 270 356 260 336 Z"/>
  <path class="l" d="M250 352 q-14 -26 4 -44"/>
  <path class="h" d="M330 330 C352 300 372 270 386 236 C384 270 360 300 348 330 Z"/>
  <rect class="o" x="286" y="420" width="120" height="40" rx="20" transform="rotate(24 300 440)"/>
  <rect class="o" x="260" y="462" width="128" height="38" rx="19" transform="rotate(10 280 470)"/>
  <path class="t" d="M378 424 q8 10 0 20 M370 478 q8 8 2 18"/>
  <path class="l" d="M96 330 q-24 18 -6 44 M70 300 q-36 30 -10 80 M124 352 q-12 10 -2 22"/>`
}

function abacus() {
  const counts = [3, 6, 2, 7, 4]
  let rods = ''
  counts.forEach((n, r) => {
    const y = 158 + r * 48
    rods += `<path class="l" d="M110 ${y} H402"/>`
    for (let i = 0; i < 9; i++) {
      const x = i < n ? 130 + i * 25 : 382 - (8 - i) * 25
      const cls = (i + r) % 3 === 0 ? 'k' : (i + r) % 3 === 1 ? 'h' : 'p'
      rods += `<ellipse class="${cls}" cx="${x}" cy="${y}" rx="12" ry="19" stroke="${INK}" stroke-width="4"/>`
    }
  })
  return `
  <path class="o" d="M184 34 H328 V88 H184 Z"/>
  <text class="s" x="256" y="76" font-size="38" text-anchor="middle">2+2=?</text>
  <path class="l" d="M220 88 V110 M292 88 V110"/>
  <rect class="o" x="74" y="108" width="364" height="300" rx="10"/>
  <rect class="o" x="102" y="134" width="308" height="248" stroke-width="6"/>
  ${rods}
  <path class="h" d="M74 382 H438 V408 H74 Z"/>
  <path class="o" d="M92 408 L82 452 H128 L120 408 Z M392 408 L384 452 H430 L420 408 Z"/>`
}

function cards() {
  const spade = (s: number) =>
    `<path class="k" transform="scale(${s})" d="M0 -52 C22 -22 58 -2 48 26 C40 44 16 44 6 32 C8 46 12 56 22 64 L-22 64 C-12 56 -8 46 -6 32 C-16 44 -40 44 -48 26 C-58 -2 -22 -22 0 -52 Z"/>`
  const card = (deg: number, face: string) =>
    `<g transform="rotate(${deg} 256 470)"><g transform="translate(256 210)">
      <rect class="o" x="-88" y="-126" width="176" height="250" rx="14"/>${face}</g></g>`
  const back = `<rect class="x" x="-70" y="-108" width="140" height="214" rx="6"/><rect x="-70" y="-108" width="140" height="214" rx="6" fill="none" stroke="${INK}" stroke-width="4"/>
    <circle class="o" cx="0" cy="0" r="30" stroke-width="5"/><text class="s" x="0" y="11" font-size="30" text-anchor="middle">21</text>`
  const ace = `${spade(1.2)}
    <text class="s" x="-70" y="-84" font-size="38">A</text><g transform="translate(-58 -62)">${spade(0.3)}</g>
    <g transform="rotate(180)"><text class="s" x="-70" y="-84" font-size="38">A</text><g transform="translate(-58 -62)">${spade(0.3)}</g></g>`
  return card(-22, back) + card(-4, back) + card(16, ace)
}

function arch() {
  let stones = ''
  for (let a = 180; a <= 360; a += 15) {
    const [x1, y1] = polar(256, 236, 100, a)
    const [x2, y2] = polar(256, 236, 146, a)
    stones += `<path class="t" d="M${P(x1, y1)} L${P(x2, y2)}"/>`
  }
  const star = [...ngon(256, 214, 30, 3, -90), ...ngon(256, 214, 30, 3, 90)]
  return `
  <path class="o" d="M106 452 V236 A150 150 0 0 1 406 236 V452 Z"/>
  ${stones}
  <path class="l" d="M156 452 V236 A100 100 0 0 1 356 236 V452"/>
  <path class="x" d="M162 452 V238 A94 94 0 0 1 350 238 V452 Z"/>
  <circle class="o" cx="256" cy="214" r="42"/>
  <path class="l" d="${poly(star.slice(0, 3))} ${poly(star.slice(3))}"/>
  <path class="l" d="M106 300 H156 M356 300 H406 M106 360 H156 M356 360 H406"/>
  <path class="o" d="M76 450 H436 V476 H76 Z"/>
  <path class="o" d="M150 330 Q150 300 186 300 H326 Q362 300 362 330 V384 Q362 412 330 412 H292 Q282 392 256 392 Q230 392 220 412 H182 Q150 412 150 384 Z"/>
  <circle class="x" cx="206" cy="352" r="30"/><circle cx="206" cy="352" r="30" fill="none" stroke="${INK}" stroke-width="6"/>
  <circle class="x" cx="306" cy="352" r="30"/><circle cx="306" cy="352" r="30" fill="none" stroke="${INK}" stroke-width="6"/>
  <path class="l" d="M150 340 Q110 340 96 320 M362 340 Q402 340 416 320"/>
  <path class="t" d="M196 336 q8 -6 16 -4" stroke="${PAPER}" stroke-width="6"/>`
}

function envelope() {
  const blob = Array.from({ length: 14 }, (_, i) => polar(256, 282, i % 2 ? 50 : 44, i * (360 / 14)))
  return `
  <path class="o" d="M60 132 H452 V392 H60 Z"/>
  <path class="t" d="M60 392 L214 256 M452 392 L298 256"/>
  <path class="h" d="M60 132 L256 286 L452 132 Z"/>
  <path class="l" d="M60 132 L256 286 L452 132"/>
  <path class="k" d="${poly(blob)}"/>
  <circle cx="256" cy="282" r="32" fill="none" stroke="${PAPER}" stroke-width="3"/>
  <text x="256" y="296" font-size="38" text-anchor="middle" font-family="'Times New Roman',serif" font-weight="bold" fill="${PAPER}">M</text>
  <path class="o" d="M372 150 h54 v62 h-54 Z" stroke-dasharray="4 5"/>
  <path class="h" d="M380 158 h38 v46 h-38 Z"/>
  <path class="l" d="M24 200 h26 M10 236 h40 M28 272 h22"/>`
}

function eye() {
  let iris = ''
  for (let a = 0; a < 360; a += 12) {
    const [x1, y1] = polar(256, 258, 44, a)
    const [x2, y2] = polar(256, 258, 82, a)
    iris += `<path class="t" d="M${P(x1, y1)} L${P(x2, y2)}"/>`
  }
  let lashes = ''
  for (let i = 0; i <= 8; i++) {
    const t = 0.12 + i * 0.095
    const x = 96 + (416 - 96) * t
    const y = 256 - Math.sin(Math.PI * t) * 112
    lashes += `<path class="l" d="M${P(x, y)} l${((t - 0.5) * 30).toFixed(1)} -26"/>`
  }
  return `
  <path class="l" d="M54 150 V104 H112 M400 104 H458 V150 M54 362 V408 H112 M400 408 H458 V362" stroke-width="12"/>
  <rect class="k" x="54" y="62" width="158" height="34"/>
  <text x="66" y="86" font-size="20" font-family="'Courier New',monospace" font-weight="bold" fill="${PAPER}">FACE 0.98</text>
  <path class="o" d="M86 258 Q256 96 426 258 Q256 420 86 258 Z"/>
  <path class="l" d="M110 210 Q256 80 402 210"/>
  ${lashes}
  <circle class="o" cx="256" cy="258" r="92"/>
  <circle class="h" cx="256" cy="258" r="86"/>
  <circle class="p" cx="256" cy="258" r="82"/>
  ${iris}
  <circle class="k" cx="256" cy="258" r="42"/>
  <circle class="p" cx="236" cy="236" r="12"/>
  <path class="l" d="M256 120 V150 M256 366 V396 M130 258 H150 M362 258 H382" stroke-width="5"/>`
}

function target() {
  const rings = [178, 142, 106, 70, 34]
    .map((r, i) => `<circle cx="276" cy="276" r="${r}" class="${i % 2 ? 'k' : 'o'}" ${i % 2 ? '' : 'stroke-width="7"'}/>`)
    .join('')
  const ball = (x: number, y: number, r: number) =>
    `<circle class="o" cx="${x}" cy="${y}" r="${r}" stroke-width="6"/><path class="t" d="M${x - r * 0.4} ${y - r * 0.35} q${r * 0.2} -${r * 0.25} ${r * 0.5} -${r * 0.2}"/>`
  return `
  ${rings}
  <path class="h" d="M276 98 A178 178 0 0 1 454 276 L420 276 A144 144 0 0 0 276 132 Z" opacity="0.85"/>
  <path class="l" d="M60 120 Q140 150 196 214 M44 200 Q110 210 150 250 M110 60 Q170 110 200 160" stroke-dasharray="2 14"/>
  ${ball(204, 220, 24)}${ball(150, 252, 18)}${ball(198, 162, 16)}
  <path class="k" d="M430 70 l6 18 l18 6 l-18 6 l-6 18 l-6 -18 l-18 -6 l18 -6 Z"/>
  <path class="k" d="M70 400 l4 12 l12 4 l-12 4 l-4 12 l-4 -12 l-12 -4 l12 -4 Z"/>`
}

function flame() {
  return `
  <path class="o" d="M110 444 L402 404 L410 430 L118 470 Z"/>
  <path class="o" d="M120 400 L398 456 L392 480 L114 424 Z"/>
  <path class="h" d="M128 420 L390 470 L392 480 L114 424 Z"/>
  <path class="o" d="M256 438 C156 440 128 358 166 292 C186 256 176 222 194 186 C214 232 232 238 242 220 C252 162 234 114 276 64 C286 134 334 164 344 222 C354 204 350 184 356 164 C404 224 412 318 384 384 C364 424 322 440 256 438 Z"/>
  <path class="x" d="M256 420 C206 420 192 372 212 334 C224 312 226 290 234 270 C246 300 262 304 268 288 C276 256 272 232 290 210 C300 254 330 280 332 322 C336 372 310 420 256 420 Z"/>
  <path class="l" d="M200 300 q14 -40 0 -70 M320 260 q10 -30 -4 -58"/>
  <path class="o" d="M96 46 C120 86 146 112 146 140 C146 166 126 184 100 184 C74 184 54 166 54 140 C54 112 76 86 96 46 Z"/>
  <path class="t" d="M80 130 q4 -20 18 -30" stroke-width="6"/>
  <path class="l" d="M100 200 v20 M80 204 v12 M120 204 v12"/>
  <path class="o" d="M330 96 q-4 -36 34 -38 q14 -30 48 -16 q34 -6 40 26 q30 8 20 36 Z"/>
  <path class="h" d="M334 100 H470 q-4 10 -16 10 H346 q-10 0 -12 -10 Z"/>`
}

function numbers() {
  return `
  <g transform="rotate(-8 180 160)">
    <path class="o" d="M70 90 H300 V232 H70 L40 196 V126 Z"/>
    <circle class="o" cx="70" cy="161" r="12" stroke-width="5"/>
    <text class="s" x="190" y="200" font-size="120" text-anchor="middle">42</text>
  </g>
  <path class="l" d="M58 160 q-40 30 -10 80 q20 30 -6 60"/>
  <path class="l" d="M300 220 Q370 230 360 290" stroke-width="7"/>
  <path class="k" d="M342 278 L362 314 L380 276 Z"/>
  <g transform="rotate(5 330 380)">
    <path class="o" d="M180 318 H470 V446 H180 L152 414 V350 Z"/>
    <circle class="o" cx="182" cy="382" r="11" stroke-width="5"/>
    <text class="s" x="330" y="398" font-size="48" text-anchor="middle">сорок два</text>
  </g>`
}

function tent() {
  const scallop = Array.from({ length: 8 }, (_, i) => `A 23 18 0 0 0 ${80 + (i + 1) * 44} 232`).join(' ')
  let roof = ''
  for (let i = 0; i < 8; i++) {
    if (i % 2) continue
    roof += `<path class="h" d="M256 64 L${80 + i * 44} 232 L${80 + (i + 1) * 44} 232 Z"/>`
  }
  let walls = ''
  for (let i = 0; i < 8; i++) if (i % 2 === 0) walls += `<path class="h" d="M${96 + i * 40} 240 H${136 + i * 40} V440 H${96 + i * 40} Z"/>`
  return `
  <path class="l" d="M256 64 V20"/>
  <path class="k" d="M256 20 L310 34 L256 48 Z"/>
  <path class="o" d="M96 240 H416 V444 H96 Z"/>
  ${walls}
  <path class="l" d="M96 240 H416 V444 H96 Z"/>
  <path class="k" d="M210 444 Q232 340 256 300 Q280 340 302 444 Z"/>
  <path class="o" d="M256 300 Q236 360 214 444 L196 444 Q214 360 256 300 Z M256 300 Q276 360 298 444 L316 444 Q298 360 256 300 Z"/>
  <path class="o" d="M256 64 L432 232 L80 232 Z"/>
  ${roof}
  <path class="l" d="M256 64 L432 232 L80 232 Z"/>
  <path class="o" d="M80 232 ${scallop} L432 232 Z" stroke-width="7"/>
  <path class="l" d="M56 452 H456"/>
  <path class="l" d="M80 232 L40 452 M432 232 L472 452"/>`
}

function cabinet() {
  let drawers = ''
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 1) continue
      const x = 128 + c * 88
      const y = 214 + r * 52
      drawers += `<rect class="o" x="${x}" y="${y}" width="80" height="44" stroke-width="5"/><rect x="${x + 26}" y="${y + 8}" width="28" height="12" fill="none" stroke="${INK}" stroke-width="3"/><circle class="k" cx="${x + 40}" cy="${y + 30}" r="5"/>`
    }
  return `
  <path class="o" d="M172 194 Q172 60 256 54 Q340 60 340 194 Z"/>
  <path class="t" d="M196 170 Q194 90 236 72" stroke-width="6"/>
  <path class="k" d="M256 130 q-30 -30 -40 0 q10 26 40 6 q30 20 40 -6 q-10 -30 -40 0 Z"/>
  <path class="l" d="M256 132 V168 M250 120 l-10 -18 M262 120 l10 -18"/>
  <path class="o" d="M156 188 H356 V204 H156 Z"/>
  <path class="o" d="M110 200 H402 V438 H110 Z"/>
  ${drawers}
  <path class="o" d="M216 318 H296 L330 300 V350 L296 366 H216 Z"/>
  <path class="h" d="M296 318 L330 300 V350 L296 366 Z"/>
  <path class="o" d="M216 318 H296 V366 H216 Z"/>
  <circle class="k" cx="256" cy="346" r="5"/>
  <path class="l" d="M230 316 q-6 -40 16 -60 q8 18 -4 30"/>
  <path class="o" d="M96 438 H416 V456 H96 Z"/>
  <path class="o" d="M120 456 h28 l-6 22 h-16 Z M364 456 h28 l-6 22 h-16 Z"/>`
}

function polyhedron() {
  const phi = (1 + Math.sqrt(5)) / 2
  const raw: [number, number, number][] = []
  for (const a of [-1, 1]) for (const b of [-1, 1]) raw.push([0, a, b * phi], [a, b * phi, 0], [b * phi, 0, a])
  const ry = 0.45, rx = 0.32
  const v = raw.map(([x, y, z]) => {
    const x1 = x * Math.cos(ry) + z * Math.sin(ry)
    const z1 = -x * Math.sin(ry) + z * Math.cos(ry)
    const y1 = y * Math.cos(rx) - z1 * Math.sin(rx)
    const z2 = y * Math.sin(rx) + z1 * Math.cos(rx)
    return { x: 256 + x1 * 108, y: 222 + y1 * 108, z: z2 }
  })
  const edges: [number, number][] = []
  for (let i = 0; i < raw.length; i++)
    for (let j = i + 1; j < raw.length; j++) {
      const d = Math.hypot(raw[i][0] - raw[j][0], raw[i][1] - raw[j][1], raw[i][2] - raw[j][2])
      if (Math.abs(d - 2) < 0.01) edges.push([i, j])
    }
  const back = edges.filter(([a, b]) => v[a].z + v[b].z < 0)
  const front = edges.filter(([a, b]) => v[a].z + v[b].z >= 0)
  const line = (e: [number, number][], cls: string) => e.map(([a, b]) => `<path class="${cls}" d="M${P(v[a].x, v[a].y)} L${P(v[b].x, v[b].y)}"/>`).join('')
  const dots = [...v].sort((a, b) => a.z - b.z).map((p) => {
    const r = 13 + p.z * 3
    return `<circle class="o" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r.toFixed(1)}" stroke-width="5"/><path class="h" d="M${P(p.x + r * 0.2, p.y - r * 0.95)} A${r} ${r} 0 0 1 ${P(p.x - r * 0.95, p.y + r * 0.3)} A${r * 1.2} ${r * 1.2} 0 0 0 ${P(p.x + r * 0.2, p.y - r * 0.95)} Z" transform="rotate(180 ${p.x.toFixed(1)} ${p.y.toFixed(1)})"/>`
  }).join('')
  return `
  <path class="o" d="M40 420 L150 352 H472 L362 420 Z"/>
  <path class="h" d="M60 410 L156 360 H440 L350 410 Z" opacity="0.7"/>
  <ellipse cx="256" cy="384" rx="110" ry="16" class="k" opacity="0.8"/>
  <circle cx="256" cy="222" r="178" fill="${PAPER}" opacity="0.001"/>
  ${line(back, 't')}${line(front, 'l')}${dots}`
}

// Things that fall past you in the clouds.
function umbrella() {
  return `
  <path class="o" d="M76 236 Q100 92 256 80 Q412 92 436 236 Q404 214 372 236 Q340 212 314 236 Q286 214 256 236 Q226 214 198 236 Q172 212 140 236 Q108 214 76 236 Z"/>
  <path class="h" d="M256 80 Q300 120 314 236 Q340 212 372 236 Q360 110 256 80 Z"/>
  <path class="l" d="M256 80 Q212 120 198 236 M256 80 Q160 110 140 236 M256 80 V236"/>
  <path class="l" d="M256 236 V420 Q256 460 222 460 Q192 460 192 430" stroke-width="12"/>
  <path class="l" d="M256 60 V82" stroke-width="10"/>`
}

function watch() {
  let ticks = ''
  for (let i = 0; i < 12; i++) {
    const [x1, y1] = polar(256, 290, 120, i * 30)
    const [x2, y2] = polar(256, 290, i % 3 ? 132 : 140, i * 30)
    ticks += `<path class="l" d="M${P(x1, y1)} L${P(x2, y2)}" stroke-width="${i % 3 ? 5 : 9}"/>`
  }
  return `
  <path class="l" d="M256 120 Q220 60 170 70 Q120 80 110 40" stroke-dasharray="14 6" stroke-width="10"/>
  <circle class="o" cx="256" cy="116" r="20"/>
  <rect class="o" x="240" y="128" width="32" height="28" rx="6"/>
  <circle class="o" cx="256" cy="290" r="156"/>
  <circle class="h" cx="256" cy="290" r="148"/>
  <circle class="o" cx="256" cy="290" r="138" stroke-width="6"/>
  ${ticks}
  <path class="l" d="M256 290 L256 186 M256 290 L326 330" stroke-width="10"/>
  <circle class="k" cx="256" cy="290" r="12"/>`
}

function hat() {
  return `
  <path class="o" d="M150 300 Q140 130 256 120 Q372 130 362 300 Z"/>
  <path class="h" d="M300 128 Q360 150 362 300 L330 300 Q336 170 300 128 Z"/>
  <path class="k" d="M150 270 H362 V300 H150 Z"/>
  <path class="o" d="M60 316 Q90 288 160 296 H352 Q422 288 452 316 Q430 350 256 344 Q82 350 60 316 Z"/>
  <path class="t" d="M182 160 Q200 140 232 136" stroke-width="7"/>`
}

const DRAW: Record<IconId | 'umbrella' | 'watch' | 'hat', () => string> = {
  ball, goal, kettlebell, newspaper, typewriter, manicule, polyhedron, gnome, ear, abacus, cards, arch,
  envelope, eye, target, flame, numbers, tent, cabinet, umbrella, watch, hat,
}

export type DecorId = 'umbrella' | 'watch' | 'hat'

export function iconSvg(id: IconId | DecorId): string {
  return wrap(DRAW[id]())
}
