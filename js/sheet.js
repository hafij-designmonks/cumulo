/* The planner's drawing sheet (v17, round 10f: the plan roof is panels falling from each peak, like the user's drone photo. v15, round 10e: roof light along the ridge and deeper at both eaves; a satin dark raised dance floor; no king-pole dots on the floor's edges. v12, round 10d: gradient roof like the elevation, round-ended raised dance floor, no side-pole dots, one round per 20 guests. v9, round 10: no trees, lawn, shadows, guy ropes, seams or north arrow; both drawings centred. v8, 2026-12-13: simpler on the user's word: no zone references, grid, path, festoons, subtitles,
   eave note or title strip, the left column carries the numbers; fewer trees, a lighter lawn. v7, 2026-12-13: lighter detail, fewer and smaller rounds of 12 on an even grid): the tent as an architect would draw it for a client, laid out for the
   half-bleed planner (a 640 x 704 portrait panel on the right).
   1 · site plan, drawn small with white space round it: a stippled lawn that fades out, the roof as canvas gores with their
       seams (toned by a sun at the upper right, the far side hatched), a hatched cast shadow, guy ropes and stakes, chairs and
       place settings, parquet dance floor, bar with stools, stage, lounge sofas, an entrance awning and gravel path with
       festoon lights, seeded trees with canopy texture and their own shadows, a north arrow and dimensions;
   2 · south elevation at the same scale (unchanged in spirit: the user likes it), projection lines link the two;
   a two-row title strip with the client's numbers. Ink greys on paper only; no blur, no filters.
   Line weights: 1.4 tent outline, .8 furniture, .4 grid and dimensions. Labels small caps, letter-spaced, Poppins. */
import { sizeTent, M, fmt } from './tent.js?v=1';

const INK = '#0b0b0b', MID = 'rgba(0,0,0,.5)';
const P2 = Math.PI * 2, SUN = [Math.SQRT1_2, -Math.SQRT1_2];   // sun at the upper right, in plan (x east, y south)
const n1 = (v) => +v.toFixed(1);
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let uid = 0;

/* a scalloped canopy outline through n jittered points */
function canopy(x, y, r, R) {
  const n = 13 + Math.floor(R() * 5), pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * P2 + R() * .16, rr = r * (.86 + R() * .14); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  return pts;
}
const scal = (P, k) => `M${n1(P[0][0])} ${n1(P[0][1])}` + P.map((p, i) => { const q = P[(i + 1) % P.length], c = Math.hypot(q[0] - p[0], q[1] - p[1]) * k; return ` A${n1(c)} ${n1(c)} 0 0 1 ${n1(q[0])} ${n1(q[1])}`; }).join('') + 'Z';

export function sheetSVG(g, style, ex, unit = 'ft', W = 640, H = 704) {
  const t = sizeTent(g, style, ex), id = `s${++uid}`, ft = unit === 'ft';
  const U = (v) => (ft ? `${Math.round(v)} FT` : `${M(v)} M`);
  const hp = .5 * t.w + 3, he = 8, guy = 6;                         // king pole height, eave height, guy-rope run (ft)
  const fi = 16, IX0 = fi, IY0 = fi, IX1 = W - fi, IY1 = H - fi;
  const wide = W >= 820, TB = 0, ty = IY1 - TB;
  const GROUND = ty - 40, PT = IY0 + 64, GAP = 66, espan = hp + 3.8, span = t.w + 2 * guy;
  const sc = Math.min(.86 * (GROUND - PT - 18 - GAP) / (t.w + 8 + espan), (IX1 - IX0) * .68 / t.l, 6.4);   // v9: larger now the sheet is calmer
  const L = t.l * sc, Wd = t.w * sc, cap = t.cap * sc;
  const free = (GROUND - PT - 18 - GAP) - (span + espan) * sc;
  const ETY = GROUND - espan * sc - 34, DK = 3 * sc + 14;   // v9: the dimension sits close to the tent (no guy ropes drawn now)
  const x0 = (W - L) / 2, y0 = (IY0 + 44 + ETY - 18) / 2 - (Wd - DK) / 2, cyP = y0 + Wd / 2;   // v9 (round 10): both drawings centred on the card
  const X = (f) => x0 + f * sc, Y = (f) => y0 + f * sc, YE = (h) => GROUND - h * sc;                                          // top of the elevation title
  const PY0 = IY0 + 4, PY1 = ETY - 8;                                  // the plan's own area
  const R = rng(t.l * 13 + t.w * 7);   // seeded by the tent size only, so adding guests keeps the same garden
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:static;display:block;font-family:Poppins">`;
  s += `<defs><clipPath id="${id}pa"><rect x="${IX0}" y="${PY0}" width="${IX1 - IX0}" height="${n1(PY1 - PY0)}"/></clipPath>`;
  s += `<linearGradient id="${id}rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#fbfbfb"/><stop offset="1" stop-color="#e2e2e4"/></linearGradient>`;
  s += `<linearGradient id="${id}pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e3e6"/><stop offset=".5" stop-color="#fafafa"/><stop offset=".5" stop-color="#e3e3e6"/><stop offset="1" stop-color="#f7f7f8"/></linearGradient>`;   // v21 (the user's drawing): two roof slopes folded at the ridge, each grey at its top edge to near white at its lower edge
  s += `<linearGradient id="${id}dg" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#7b7b80"/><stop offset=".38" stop-color="#5a5a5f"/><stop offset=".5" stop-color="#6c6c71"/><stop offset="1" stop-color="#3a3a3e"/></linearGradient>`;   // v15: a satin dark floor with one soft sheen
  s += `<pattern id="${id}h" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="2.4" stroke="${INK}" stroke-width=".4" stroke-opacity=".28"/></pattern>`;
  s += `<pattern id="${id}hl" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3.2" stroke="${INK}" stroke-width=".35" stroke-opacity=".17"/></pattern>`;

  // the tent outline, inset by `ins` ft
  const outline = (ins, dx = 0, dy = 0) => { const c = cap - ins * sc, hb = Wd / 2 - ins * sc, xa = x0 + cap + dx, xb = x0 + L - cap + dx, ya = cyP - hb + dy, yb = cyP + hb + dy; return `M${n1(xa)} ${n1(ya)} H${n1(xb)} A${n1(c)} ${n1(hb)} 0 0 1 ${n1(xb)} ${n1(yb)} H${n1(xa)} A${n1(c)} ${n1(hb)} 0 0 1 ${n1(xa)} ${n1(ya)}Z`; };
  s += `<clipPath id="${id}tc"><path d="${outline(0)}"/></clipPath></defs>`;

  /* ---------- the sheet: one hairline frame ---------- */
  s += `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" fill="none" stroke="rgba(0,0,0,.14)" stroke-width=".5"/>`;

  /* ---------- 1 · site plan ---------- */
  // perimeter poles: every 10 ft on the straight sides, evenly round the elliptical ends; each with its outward normal
  const per = [];
  for (let f = t.cap; f <= t.l - t.cap + .1; f += 10) { per.push({ x: f, y: 0, nx: 0, ny: -1 }); per.push({ x: f, y: t.w, nx: 0, ny: 1 }); }
  const a = t.cap, b = t.w / 2, arc = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) / 2, nc = Math.max(2, Math.round(arc / 10));
  for (let i = 1; i < nc; i++) {
    const th = Math.PI / 2 + Math.PI * i / nc, c = Math.cos(th), sn = Math.sin(th), nl = Math.hypot(c / a, sn / b);
    per.push({ x: t.cap + a * c, y: b + b * sn, nx: c / a / nl, ny: sn / b / nl, cap: 'L' });
    per.push({ x: t.l - t.cap - a * c, y: b + b * sn, nx: -c / a / nl, ny: sn / b / nl, cap: 'R' });
  }
  const kp = t.poles.map(([px]) => px), nearK = (p) => (p.cap === 'L' ? 0 : p.cap === 'R' ? kp.length - 1 : kp.reduce((bi, k, i) => (Math.abs(k - p.x) < Math.abs(kp[bi] - p.x) ? i : bi), 0));
  const isEntry = (p) => p.cap === 'R' && Math.abs(p.ny) < .45;    // the entrance is at the east end, on the path
  // distance (px) from a point to the tent's footprint, roughly; negative inside
  const dTent = (px, py) => { const fx = (px - x0) / sc, fy = (py - y0) / sc, dx = Math.max(0, Math.abs(fx - t.l / 2) - (t.l / 2 - t.cap)), dy = Math.abs(fy - t.w / 2); return (Math.hypot(dx / t.cap, dy / (t.w / 2)) - 1) * (t.cap + t.w / 2) / 2 * sc; };

  // layout of the site round the tent
  const pw = clamp(3.2 * sc, 7, 14), pxs = X(t.l) + 2.4 * sc, pxe = IX1 - 22, drift = 12;
  const pathY = (x) => { const k = clamp((x - pxs) / (pxe - pxs), 0, 1); return cyP + drift * k * k * (3 - 2 * k); };
  const dyl = y0 - DK, dxl = x0 - DK;
  const Dl = clamp((guy + 12) * sc, 62, 104);                       // how far the lawn reaches past the tent
  const keep = [
    { x0: dxl - 14, x1: x0 + L + (guy + 2) * sc, y0: dyl - 12, y1: y0 + Wd + (guy + 2) * sc },     // tent, ropes, dimensions
    { x0: pxs - 6, x1: pxe + 30, y0: cyP - pw - 30, y1: cyP + pw + drift + 26 },                       // path, festoons and label
    { x0: IX0, x1: IX0 + 250, y0: IY0, y1: IY0 + 52 }, { x0: IX1 - 60, x1: IX1, y0: IY0, y1: IY0 + 70 }, // plan title, north arrow
    { x0: IX0, x1: IX0 + 170, y0: ETY - 4, y1: GROUND },                                                // elevation title
  ];

  // v9 (round 10): no lawn stipple, trees, cast shadows or guy ropes: the tent alone on the paper
  // the entrance: an awning over the east door, a mat, an arrow in
  {
    const ex0 = X(t.l), hw = Math.max(3.2 * sc, pw + 3), ad = Math.max(2.4 * sc, 7);
    s += `<path d="M${n1(ex0 - 1)} ${n1(cyP - hw)} H${n1(ex0 + ad)} V${n1(cyP + hw)} H${n1(ex0 - 1)}" fill="#fff" stroke="${INK}" stroke-width=".6"/>`;
    s += `<line x1="${n1(ex0 + ad * .5)}" y1="${n1(cyP - hw)}" x2="${n1(ex0 + ad * .5)}" y2="${n1(cyP + hw)}" stroke="rgba(0,0,0,.3)" stroke-width=".4"/>`;
  }

  // the tent: the floor, then the roof as canvas gores (toned by the sun, the far side hatched), seams, wall line, outline
  // v21 (round 10h, the user's drawing): the roof as two slopes folded along the ridge line; each slope runs grey at its top
  // edge to near white at its lower edge, so the fold shows as a crisp line down the middle. No panels, no seams
  s += `<path d="${outline(0)}" fill="url(#${id}pg)"/>`;   // v12: the same soft light-to-grey gradient as the elevation, no faceted gores
  s += `<path d="${outline(0)}" fill="none" stroke="${INK}" stroke-width="1.4" class="ol" pathLength="1"/>`;
  // v12: no side-pole dots: the outline alone

  // zones: clean labelled shapes; each keeps a free slot for its label so the words never sit on the furniture
  const fs = sc < 2.6 ? 5.8 : 6.5;
  const lbl = (x, y, txt, zw, zh, box = true) => {
    const cw2 = fs * .75, w = txt.length * cw2 + 8, two = w > zw - 4 && txt.includes(' ') && zh > 30, rot = !two && w > zw - 4 && zh > zw;
    const ln = two ? txt.split(' ') : [txt], lw = Math.max(...ln.map((q) => q.length)) * cw2 + 8, hh = ln.length * (fs + 2) + 1.5;
    const body = (box ? `<rect x="${n1(-lw / 2)}" y="${n1(-hh / 2)}" width="${n1(lw)}" height="${n1(hh)}" fill="#fff"/>` : '') + ln.map((q, i) => `<text y="${n1(fs * .37 + (i - (ln.length - 1) / 2) * (fs + 2))}" font-size="${fs}" letter-spacing="1.1" text-anchor="middle" fill="${INK}">${q}</text>`).join('');
    return `<g transform="translate(${n1(x)} ${n1(y)})${rot ? ' rotate(-90)' : ''}">${body}</g>`;
  };
  const fw = (v) => n1(v);
  let floorBox = null;
  for (const z of t.zones) {
    const zx = X(z.x), zy = Y(z.y), zw = z.w * sc, zh = z.h * sc;
    s += `<g class="it" style="animation-delay:${Math.round(60 + zx / W * 520)}ms">`;
    if (z.k === 'Dance floor') {
      // v15 (round 10e): a raised, round-ended satin dance floor in the tent's proportions: a dark top with one soft sheen and
      // its plinth showing below it to the south-east. Nothing drawn on it but its name
      const fw2 = zw * 1.3, fh2 = Math.min(zh * .8, fw2 * t.w / t.l), fcx = zx + zw / 2, fcy = zy + zh / 2, ry = fh2 / 2, rx = Math.min(fw2 / 2, ry * t.cap / (t.w / 2));
      const fl = (dx = 0, dy = 0) => { const a1 = fcx - fw2 / 2 + rx + dx, b1 = fcx + fw2 / 2 - rx + dx, y1 = fcy - ry + dy, y2 = fcy + ry + dy; return `M${n1(a1)} ${n1(y1)} H${n1(b1)} A${n1(rx)} ${n1(ry)} 0 0 1 ${n1(b1)} ${n1(y2)} H${n1(a1)} A${n1(rx)} ${n1(ry)} 0 0 1 ${n1(a1)} ${n1(y1)}Z`; };
      const pl = Math.max(3, .7 * sc);
      floorBox = { x0: fcx - fw2 / 2, x1: fcx + fw2 / 2, y0: fcy - ry, y1: fcy + ry + pl };
      s += `<path d="${fl(pl * .6, pl)}" fill="#2a2a2d"/>`;
      s += `<path d="${fl()}" fill="url(#${id}dg)" stroke="${INK}" stroke-width=".8"/>`;
      s += `<g transform="translate(${n1(fcx)} ${n1(fcy)})"><text y="${n1(fs * .37)}" font-size="${fs}" letter-spacing="1.1" text-anchor="middle" fill="#fff">DANCE FLOOR</text></g>`;

    } else if (z.k === 'Bar') {
      // the counter and the back bar against the wall; the label stands in the free strip in front of the counter
      s += `<rect x="${fw(zx)}" y="${fw(zy)}" width="${fw(zw)}" height="${fw(zh)}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width=".4" stroke-dasharray="1.5 1.5"/>`;
      const cy0 = zy + 2.7 * sc;
      s += `<rect x="${fw(zx + .6 * sc)}" y="${fw(cy0)}" width="${fw(zw - 1.2 * sc)}" height="${fw(1.8 * sc)}" rx="${fw(.4 * sc)}" fill="#fff" stroke="${INK}" stroke-width=".7"/>`;
      s += `<line x1="${fw(zx + .6 * sc)}" y1="${fw(zy + zh - .7 * sc)}" x2="${fw(zx + zw - .6 * sc)}" y2="${fw(zy + zh - .7 * sc)}" stroke="${INK}" stroke-width=".6"/>`;
      s += lbl(zx + zw / 2, zy + 1.35 * sc, 'BAR', zw, zh, false);
    } else if (z.k === 'Stage') {
      const ph = zh - 1.4 * sc;
      s += `<rect x="${fw(zx)}" y="${fw(zy)}" width="${fw(zw)}" height="${fw(ph)}" fill="#fff" stroke="${INK}" stroke-width=".8"/>`;
      s += `<rect x="${fw(zx + zw / 2 - 2.5 * sc)}" y="${fw(zy + ph)}" width="${fw(5 * sc)}" height="${fw(1 * sc)}" fill="#fff" stroke="${INK}" stroke-width=".4"/>`;
      for (const sx of [zx + .5 * sc, zx + zw - 1.7 * sc]) s += `<rect x="${fw(sx)}" y="${fw(zy + .5 * sc)}" width="${fw(1.2 * sc)}" height="${fw(1.2 * sc)}" fill="${INK}"/>`;
      s += lbl(zx + zw / 2, zy + ph * .58, 'STAGE', zw, zh, false);
    } else if (z.k === 'Lounge') {
      // a rug and two facing sofas; the label sits on the open rug between them
      s += `<rect x="${fw(zx + .8 * sc)}" y="${fw(zy + .8 * sc)}" width="${fw(zw - 1.6 * sc)}" height="${fw(zh - 1.6 * sc)}" fill="#fff" stroke="rgba(0,0,0,.3)" stroke-width=".4" stroke-dasharray="1.5 1.5"/>`;
      const sofa = (sx, sy, sw, sh2, top) => { const by = top ? sy + .7 * sc : sy + sh2 - .7 * sc; return `<rect x="${fw(sx)}" y="${fw(sy)}" width="${fw(sw)}" height="${fw(sh2)}" rx="${fw(.4 * sc)}" fill="#fff" stroke="${INK}" stroke-width=".7"/><line x1="${fw(sx)}" y1="${fw(by)}" x2="${fw(sx + sw)}" y2="${fw(by)}" stroke="rgba(0,0,0,.45)" stroke-width=".4"/>`; };
      s += sofa(zx + 2.6 * sc, zy + 1.3 * sc, zw - 5.2 * sc, 2.1 * sc, true) + sofa(zx + 2.6 * sc, zy + zh - 3.4 * sc, zw - 5.2 * sc, 2.1 * sc, false);
      s += lbl(zx + zw / 2, zy + zh / 2, 'LOUNGE', zw, zh, false);
    }
    s += `</g>`;
  }
  // tables: drawn as rounds of 12 (cocktail: one high table per 12 guests), a little smaller and on a tighter, even staggered
  // grid that fills outward from the dance floor in whole columns. The tent size and the guest maths stay as tent.js has them.
  const SEAT = 12, seated = style === 'seated', TR = seated ? 2.1 : 1.1, STEP = seated ? 9.4 : 7.4, keepR = seated ? 3.6 : 2.9;
  const gx = kp.slice(1).map((k, i) => (k + kp[i]) / 2), mid = gx.length ? gx.reduce((b, x) => (Math.abs(x - t.l / 2) < Math.abs(b - t.l / 2) ? x : b)) : t.l / 2;
  let tabs = [];
  if (style !== 'ceremony') {
    const need = Math.ceil(g / 20), cyF = t.w / 2;   // v12: fewer marks, one round drawn per 20 guests
    const inT = (x, y, rr) => { if (x - rr < 1 || x + rr > t.l - 1 || y - rr < 1 || y + rr > t.w - 1) return false; const e = x < t.cap ? t.cap - x : x > t.l - t.cap ? x - (t.l - t.cap) : 0; if (!e) return true; const a2 = t.cap - rr - .6, b2 = t.w / 2 - rr - .6; return a2 > 0 && b2 > 0 && e * e / (a2 * a2) + (y - cyF) ** 2 / (b2 * b2) <= 1; };
    const clr = (x, y, rr) => !t.zones.filter((z) => z.k !== 'Dance floor').some((z) => x + rr > z.x - 1.5 && x - rr < z.x + z.w + 1.5 && y + rr > z.y - 1.5 && y - rr < z.y + z.h + 1.5);
    // v22 (round 10i): the rounds stand in tidy rows, mirrored about the ridge, evenly spaced and centred on the tent; never on
    // the ridge line, where the king poles stand. The old staggered fill stays as a fallback for tents too tight for rows
    const okAt = (x, y) => inT(x, y, keepR) && clr(x, y, keepR - .6) && !t.poles.some((p) => Math.hypot(p[0] - x, p[1] - y) < TR + 1.8);
    let grid = null;
    for (const nrw of [2, 4, 6]) {
      const span = t.w - 2 * keepR - 4, gap = Math.min(18, span / (nrw - 1)), c = Math.ceil(need / nrw);
      if (gap < STEP * .8) break;
      for (let c = Math.ceil(need / nrw); c <= Math.ceil(need / nrw) + 3 && !grid; c++) for (let sp = STEP * 1.35; sp >= STEP * .95 && !grid; sp -= .25) {   // fewest columns first, so the rows stay even
        // a full grid of slots; the ones a pole, the bar or the tent's end takes are left empty, the rest fill from the middle out
        const pts = [];
        for (let r = 0; r < nrw; r++) { const y = cyF + (r - (nrw - 1) / 2) * gap; for (let j = 0; j < c; j++) { const x = mid + (j - (c - 1) / 2) * sp; if (okAt(x, y)) pts.push({ t: style, x, y, j: Math.abs(j - (c - 1) / 2), r }); } }
        if (pts.length >= need) grid = pts.sort((p, q) => p.j - q.j || p.r - q.r).slice(0, need);
      }
      if (grid) break;
    }
    const dyr = STEP * .866, nr = Math.max(1, Math.floor((t.w - 2 - 2 * keepR) / dyr) + 1), yt = cyF - (nr - 1) * dyr / 2, cand = [], kn = Math.ceil(t.l / STEP) + 1;
    if (!grid) for (let r = 0; r < nr; r++) {
      const y = yt + r * dyr, o = ((r + (nr % 2 ? (nr - 1) / 2 : 0)) % 2) * STEP / 2;
      for (let k = -kn; k <= kn; k++) {
        const x = mid + k * STEP + o;
        if (!okAt(x, y)) continue;
        cand.push({ t: style, x, y, d: Math.abs(x - mid) + Math.abs(y - cyF) * .35 });
      }
    }
    tabs = grid || (cand.length >= need ? cand.sort((p, q) => p.d - q.d || p.y - q.y || p.x - q.x).slice(0, need) : t.items);
  }
  const chairs = style === 'ceremony' ? t.items : [];
  for (const it of tabs) {
    const cx = X(it.x), cy = Y(it.y);
    s += `<g class="it" style="animation-delay:${Math.round(60 + cx / W * 520)}ms">`;
    if (it.t === 'seated') {
      // chairs as light ticks (the chair backs), the table a plain round
      let ck = ''; const rc = (TR + 1.05) * sc, hl = Math.max(.9, .5 * sc);
      for (let k = 0; k < SEAT; k++) { const an = (k + .5) / SEAT * P2, px = cx + Math.cos(an) * rc, py = cy + Math.sin(an) * rc, tx = -Math.sin(an) * hl, ty2 = Math.cos(an) * hl; ck += `M${n1(px - tx)} ${n1(py - ty2)}L${n1(px + tx)} ${n1(py + ty2)}`; }
      // v11 (round 10b): no chairs drawn, the tables alone
      s += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(TR * sc)}" fill="#fff" stroke="${INK}" stroke-width=".7"/>`;
    } else {
      s += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(2.5 * sc)}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width=".4" stroke-dasharray="1.4 1.8"/>`;
      s += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(TR * sc)}" fill="#fff" stroke="${INK}" stroke-width=".7"/>`;
    }
    s += '</g>';
  }
  // ceremony chairs: one light tick per seat (the chair back), a group per row so the rows come in left to right
  if (chairs.length) {
    const rows = new Map(); for (const c of chairs) { const k = c.x.toFixed(2); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(c); }
    for (const row of rows.values()) {
      const cx = X(row[0].x + .55); let d = '';
      for (const c of row) d += `M${n1(cx)} ${n1(Y(c.y - .55))}V${n1(Y(c.y + .55))}`;
      s += `<g class="it" style="animation-delay:${Math.round(60 + cx / W * 520)}ms"><path d="${d}" stroke="rgba(0,0,0,.55)" stroke-width="${sc < 3 ? .6 : .7}" stroke-linecap="round" fill="none"/></g>`;
    }
  }
  // king poles with their peak rings, over the furniture
  for (const [px, py] of t.poles) if (!(floorBox && X(px) > floorBox.x0 - 1.4 * sc && X(px) < floorBox.x1 + 1.4 * sc && Y(py) > floorBox.y0 - 1.4 * sc && Y(py) < floorBox.y1 + 1.4 * sc)) s += `<circle cx="${n1(X(px))}" cy="${n1(Y(py))}" r="${n1(.9 * sc)}" fill="#fff" stroke="${INK}" stroke-width=".7"/><circle cx="${n1(X(px))}" cy="${n1(Y(py))}" r="${n1(Math.max(1.6, .35 * sc))}" fill="${INK}"/>`;
  if (style === 'ceremony' && t.items.length) {
    const ax = X(t.items[0].x) - 4.2 * sc;
    s += `<path d="M${n1(ax)} ${n1(cyP - 3.2 * sc)} A${n1(3.2 * sc)} ${n1(3.2 * sc)} 0 0 0 ${n1(ax)} ${n1(cyP + 3.2 * sc)}" fill="none" stroke="${INK}" stroke-width=".8"/><circle cx="${n1(ax)}" cy="${n1(cyP - 3.2 * sc)}" r="1.6" fill="${INK}"/><circle cx="${n1(ax)}" cy="${n1(cyP + 3.2 * sc)}" r="1.6" fill="${INK}"/>`;
    s += `<rect x="${n1(ax + 1.5 * sc)}" y="${n1(cyP - 1.4 * sc)}" width="${n1(X(t.items[t.items.length - 1].x) - ax)}" height="${n1(2.8 * sc)}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width=".4" stroke-dasharray="1 2"/>`;
  }
  // dimensions (architect's ticks, the text sits in a break in the line), north, plan title
  const tick = (x, y) => `M${n1(x - 2.5)} ${n1(y + 2.5)}L${n1(x + 2.5)} ${n1(y - 2.5)}`;
  const dimH = (xa, xb, y, txt) => { const tw = txt.length * 4.6 + 10, xm = (xa + xb) / 2; return `<path d="M${n1(xa - 4)} ${n1(y)}H${n1(xm - tw / 2)}M${n1(xm + tw / 2)} ${n1(y)}H${n1(xb + 4)}M${n1(xa)} ${n1(y - 4)}V${n1(y + 4)}M${n1(xb)} ${n1(y - 4)}V${n1(y + 4)}${tick(xa, y)}${tick(xb, y)}" stroke="${INK}" stroke-width=".4" fill="none"/><text x="${n1(xm)}" y="${n1(y + 2.4)}" font-size="7" text-anchor="middle" letter-spacing="1">${txt}</text>`; };
  const dimV = (x, ya, yb, txt) => { const tw = txt.length * 4.6 + 10, ym = (ya + yb) / 2; return `<path d="M${n1(x)} ${n1(ya - 4)}V${n1(ym - tw / 2)}M${n1(x)} ${n1(ym + tw / 2)}V${n1(yb + 4)}M${n1(x - 4)} ${n1(ya)}H${n1(x + 4)}M${n1(x - 4)} ${n1(yb)}H${n1(x + 4)}${tick(x, ya)}${tick(x, yb)}" stroke="${INK}" stroke-width=".4" fill="none"/><text transform="translate(${n1(x + 2.4)} ${n1(ym)}) rotate(-90)" font-size="7" text-anchor="middle" letter-spacing="1">${txt}</text>`; };
  s += dimH(x0, x0 + L, dyl, U(t.l)) + dimV(dxl, y0, y0 + Wd, U(t.w));
  const title = (x, y, n, a1, a2) => `<g transform="translate(${n1(x)} ${n1(y)})"><circle cx="9" cy="9" r="9" fill="none" stroke="${INK}" stroke-width=".6"/><text x="9" y="12" font-size="8.5" text-anchor="middle">${n}</text><text x="26" y="12" font-size="8.5" letter-spacing="1.2">${a1}</text>${a2 ? `<text x="25" y="22" font-size="6.5" letter-spacing="1" fill="${MID}">${a2}</text>` : ''}</g>`;
  const cnt = style === 'ceremony' ? `${fmt(chairs.length)} CHAIRS` : `${tabs.length} ${seated ? 'ROUNDS' : 'HIGH TABLES'} · 1 PER ${SEAT} GUESTS`;
  s += title(IX0 + 14, IY0 + 14, 1, 'SITE PLAN', '');

  /* ---------- 2 · south elevation, same scale ---------- */
  const tb = { x0: IX0 + 10, x1: IX0 + 170, y1: ETY + 28 };
  const gx0 = Math.max(IX0 + 50, x0 - 8 * sc), gx1 = Math.min(IX1 - 50, x0 + L + 8 * sc);
  s += `<line x1="${n1(gx0)}" y1="${GROUND}" x2="${n1(gx1)}" y2="${GROUND}" stroke="${INK}" stroke-width="1.2"/>`;
  let gh = ''; for (let x = gx0 + 4; x < gx1; x += 5) gh += `M${n1(x)} ${GROUND + 1}l-4.5 4.5`;
  s += `<path d="${gh}" stroke="rgba(0,0,0,.3)" stroke-width=".4"/>`;
  // the roof line: from the eave it sweeps up to each peak, sags between peaks
  const valley = he + (hp - he) * .4;
  const roofH = (f) => {
    if (f <= kp[0]) return he + (hp - he) * Math.pow(Math.max(0, f) / kp[0], 2.3);
    if (f >= kp[kp.length - 1]) return he + (hp - he) * Math.pow(Math.max(0, t.l - f) / (t.l - kp[kp.length - 1]), 2.3);
    let i = 0; while (f > kp[i + 1]) i++;
    const q = (f - kp[i]) / (kp[i + 1] - kp[i]); return valley + (hp - valley) * Math.pow(Math.abs(2 * q - 1), 2.3);
  };
  let rp = `M${n1(X(0))} ${n1(YE(he))}`; for (let f = .5; f < t.l; f += .5) rp += ` L${n1(X(f))} ${n1(YE(roofH(f)))}`; rp += ` L${n1(X(t.l))} ${n1(YE(he))}`;
  const front = per.filter((p) => p.y >= t.w / 2 - .01).sort((p, q) => p.x - q.x);
  const elev = style === 'ceremony' ? t.items : tabs, fy = Math.max(...elev.map((i) => i.y), 0);
  for (const z of t.zones) {
    if (z.k === 'Dance floor') s += `<rect x="${n1(X(z.x))}" y="${n1(YE(.35))}" width="${n1(z.w * sc)}" height="${n1(.35 * sc)}" fill="#fff" stroke="rgba(0,0,0,.45)" stroke-width=".5"/>`;
    if (z.k === 'Stage') s += `<rect x="${n1(X(z.x))}" y="${n1(YE(2))}" width="${n1(z.w * sc)}" height="${n1(2 * sc)}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width=".5"/>`;
    if (z.k === 'Bar') s += `<rect x="${n1(X(z.x + .6))}" y="${n1(YE(3.6))}" width="${n1((z.w - 1.2) * sc)}" height="${n1(3.6 * sc)}" fill="#fff" stroke="${INK}" stroke-width=".7"/><line x1="${n1(X(z.x + .4))}" y1="${n1(YE(3.6))}" x2="${n1(X(z.x + z.w - .4))}" y2="${n1(YE(3.6))}" stroke="${INK}" stroke-width="1.4"/>`;
    if (z.k === 'Lounge') s += `<path d="M${n1(X(z.x + 2))} ${GROUND} V${n1(YE(2.6))} H${n1(X(z.x + z.w - 2))} V${GROUND}" fill="#fff" stroke="rgba(0,0,0,.6)" stroke-width=".6"/><line x1="${n1(X(z.x + 2))}" y1="${n1(YE(1.5))}" x2="${n1(X(z.x + z.w - 2))}" y2="${n1(YE(1.5))}" stroke="rgba(0,0,0,.35)" stroke-width=".4"/>`;
  }
  for (const it of elev.filter((i) => i.y > fy - 1)) {
    const cx = X(it.x);
    s += `<g class="it" style="animation-delay:${Math.round(60 + cx / W * 520)}ms">`;
    if (it.t === 'seated') {
      for (const sd2 of [-1, 1]) s += `<path d="M${n1(cx + sd2 * (TR + 1.4) * sc)} ${GROUND} V${n1(YE(3.1))} M${n1(cx + sd2 * (TR + 1.4) * sc)} ${n1(YE(1.5))} H${n1(cx + sd2 * (TR + .4) * sc)} V${GROUND}" fill="none" stroke="${INK}" stroke-width=".6"/>`;
      s += `<path d="M${n1(cx - TR * sc)} ${n1(YE(2.5))} H${n1(cx + TR * sc)} L${n1(cx + (TR + .3) * sc)} ${GROUND} H${n1(cx - (TR + .3) * sc)}Z" fill="#fff" stroke="${INK}" stroke-width=".7"/>`;
      s += `<line x1="${n1(cx)}" y1="${n1(YE(2.5))}" x2="${n1(cx)}" y2="${n1(YE(3.4))}" stroke="${INK}" stroke-width=".5"/><ellipse cx="${n1(cx)}" cy="${n1(YE(3.75))}" rx="${n1(.7 * sc)}" ry="${n1(.45 * sc)}" fill="#fff" stroke="${INK}" stroke-width=".5"/>`;
    } else if (it.t === 'cocktail') {
      s += `<path d="M${n1(cx - 1.3 * sc)} ${n1(YE(3.6))} H${n1(cx + 1.3 * sc)} M${n1(cx)} ${n1(YE(3.6))} V${GROUND} M${n1(cx - .8 * sc)} ${GROUND} H${n1(cx + .8 * sc)}" stroke="${INK}" stroke-width=".8"/>`;
    } else s += `<path d="M${n1(cx + .7 * sc)} ${GROUND} V${n1(YE(3))} M${n1(cx - .7 * sc)} ${n1(YE(1.5))} H${n1(cx + .7 * sc)} M${n1(cx - .7 * sc)} ${n1(YE(1.5))} V${GROUND}" fill="none" stroke="${INK}" stroke-width=".6"/>`;
    s += '</g>';
  }
  // king poles inside, guy ropes off the ends
  for (const k of kp) s += `<line x1="${n1(X(k))}" y1="${GROUND}" x2="${n1(X(k))}" y2="${n1(YE(he - 1.2))}" stroke="rgba(0,0,0,.55)" stroke-width=".7"/>`;
  if (0) for (const p of front.filter((q) => q.cap)) { const bx = X(p.x + p.nx * guy); s += `<line x1="${n1(X(p.x))}" y1="${n1(YE(he - .6))}" x2="${n1(bx)}" y2="${GROUND}" stroke="rgba(0,0,0,.45)" stroke-width=".5"/><path d="M${n1(bx - 1.4)} ${GROUND} L${n1(bx)} ${GROUND - 2.8} L${n1(bx + 1.4)} ${GROUND}Z" fill="${INK}"/>`; }
  // the sailcloth: shaded roof, seams from each peak to its side poles, the valance, the poles
  s += `<clipPath id="${id}rf"><path d="${rp}Z"/></clipPath>`;
  s += `<path d="${rp}Z" fill="url(#${id}rg)" stroke="none"/>`;
  s += `<g clip-path="url(#${id}rf)">`;
  for (const p of front) { const k = kp[nearK(p)], sx = X(p.x), kx = X(k); s += `<path d="M${n1(sx)} ${n1(YE(he))} Q${n1(sx + (kx - sx) * .8)} ${n1(YE(he + (hp - he) * .12))} ${n1(kx)} ${n1(YE(hp))}" fill="none" stroke="rgba(0,0,0,.2)" stroke-width=".5"/>`; }
  s += `</g>`;
  s += `<path d="${rp}" fill="none" stroke="${INK}" stroke-width="1.2" class="ol" pathLength="1"/>`;
  const vx = [0, ...front.map((p) => p.x), t.l].filter((v, i, arr) => i === 0 || v - arr[i - 1] > .5);
  let vp = `M${n1(X(0))} ${n1(YE(he))} H${n1(X(t.l))} L${n1(X(t.l))} ${n1(YE(he - 1.2))}`;
  for (let i = vx.length - 1; i > 0; i--) { const xa = X(vx[i]), xb = X(vx[i - 1]); vp += ` Q${n1((xa + xb) / 2)} ${n1(YE(he - .3))} ${n1(xb)} ${n1(YE(he - 1.2))}`; }
  s += `<path d="${vp}Z" fill="#fff" stroke="${INK}" stroke-width=".7"/>`;
  for (const p of front) s += `<line x1="${n1(X(p.x))}" y1="${GROUND}" x2="${n1(X(p.x))}" y2="${n1(YE(he - 1.2))}" stroke="${INK}" stroke-width=".9"/>`;
  for (const k of kp) { const kx = X(k), ky = YE(hp); s += `<line x1="${n1(kx)}" y1="${n1(ky)}" x2="${n1(kx)}" y2="${n1(ky - 2.6 * sc)}" stroke="${INK}" stroke-width=".8"/><path d="M${n1(kx)} ${n1(ky - 2.6 * sc)} L${n1(kx + 1.9 * sc)} ${n1(ky - 2.2 * sc)} L${n1(kx)} ${n1(ky - 1.8 * sc)}Z" fill="${INK}"/>`; }
  // height dimension and the eave note
  const hx = gx0 - 10;
  s += dimV(hx, YE(hp), GROUND, U(hp));
  if (0) s += `<line x1="${n1(hx + 6)}" y1="${n1(YE(hp))}" x2="${n1(X(kp[0]) - 6)}" y2="${n1(YE(hp))}" stroke="rgba(0,0,0,.22)" stroke-width=".4" stroke-dasharray="2 3"/>`;
  s += title(IX0 + 14, ETY + 8, 2, 'ELEVATION', '');

  if (!t.fits) s += `<text x="${W / 2}" y="${n1(ty - 10)}" font-size="7" text-anchor="middle" letter-spacing="1" fill="${INK}">LARGER THAN OUR LARGEST SAILCLOTH · A PLANNER WILL DRAW A CLEAR-SPAN FOR YOU</text>`;
  s += `</svg>`;
  return { svg: s, t };
}
