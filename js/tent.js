/* Tent sizing and the plan drawn to scale, shared by the hero calculator, the planner and the enquiry (from the storyboard). */
export const NAVY = '#112D50', PAPER = '#F0F0F0';
/* ---------- tent sizing (shared by the hero card, the planner and the form) ---------- */
/* The plan is laid out in feet inside a real sailcloth outline (straight sides, elliptical ends, centre poles every ~22 ft).
   The size shown is the smallest standard tent where every table, chair and zone actually fits, so the drawing and the number never disagree. */
const SIZES = [[32, 40], [32, 60], [32, 80], [44, 62], [44, 82], [55, 75], [44, 102], [55, 95], [66, 91], [55, 115], [66, 111], [66, 131], [66, 151], [66, 171]].sort((a, b) => a[0] * a[1] - b[0] * b[1]);
const FURN = { seated: { per: 10, step: 11, r: 2.5, keep: 4.4 }, cocktail: { per: 8, step: 9, r: 1.3, keep: 3.4 } };
export function layout(w, l, g, style, ex) {
  const peaks = Math.max(2, Math.round(l / 22)), cap = w * .36, cy = w / 2;
  const inTent = (x, y, rr) => {
    if (x - rr < 1 || x + rr > l - 1 || y - rr < 1 || y + rr > w - 1) return false;
    const e = x < cap ? cap - x : x > l - cap ? x - (l - cap) : 0;
    if (!e) return true;
    const a = cap - rr - .6, b = w / 2 - rr - .6;
    return a > 0 && b > 0 && (e * e) / (a * a) + ((y - cy) ** 2) / (b * b) <= 1;
  };
  const poles = Array.from({ length: peaks }, (_, i) => [l * (i + .5) / peaks, cy]);
  // the dance floor sits on the ridge between the two middle poles; stage, bar and lounge stand against the side walls, clear of the poles
  const zones = [];
  const gaps = poles.slice(1).map((p, i) => (p[0] + poles[i][0]) / 2);
  const mid = gaps.length ? gaps.reduce((b, x) => (Math.abs(x - l / 2) < Math.abs(b - l / 2) ? x : b)) : l / 2;
  let dance = null;
  if (ex.includes('dance')) { const s = Math.sqrt(Math.max(300, g * .5 * 3)); dance = { k: 'Dance floor', x: mid - s / 2, y: cy - s / 2, w: s, h: s }; zones.push(dance); }
  if (ex.includes('stage')) zones.push({ k: 'Stage', x: mid - 8, y: 1.5, w: 16, h: 9 });
  if (ex.includes('bar')) zones.push({ k: 'Bar', x: l - cap - 18, y: w - 7.5, w: 16, h: 6 });
  if (ex.includes('lounge')) zones.push({ k: 'Lounge', x: cap + 1, y: w - 13.5, w: 14, h: 12 });
  const hit = (a, b, m) => a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y;
  const zonesOk = zones.every((z, i) => z.x >= cap * .4 && z.x + z.w <= l - cap * .4 && z.y >= 1 && z.y + z.h <= w - 1 &&
    inTent(z.x + .3, z.y + .3, .2) && inTent(z.x + z.w - .3, z.y + .3, .2) && inTent(z.x + .3, z.y + z.h - .3, .2) && inTent(z.x + z.w - .3, z.y + z.h - .3, .2) &&
    zones.every((o, j) => j === i || !hit(z, o, 1.5)) && (z === dance || poles.every((p) => p[0] < z.x - 1 || p[0] > z.x + z.w + 1 || p[1] < z.y - 1 || p[1] > z.y + z.h + 1)));
  const clearOf = (x, y, rr) => !zones.some((z) => x + rr > z.x - 1.5 && x - rr < z.x + z.w + 1.5 && y + rr > z.y - 1.5 && y - rr < z.y + z.h + 1.5);
  let items = [], need;
  if (style === 'ceremony') {
    need = g;
    const aisle = 6, cw = 1.75, row = 3;
    for (let x = cap * .6 + 7; x < l - 2 && items.length < g; x += row) for (const sd of [-1, 1]) for (let k = 0; items.length < g; k++) {
      const y = cy + sd * (aisle / 2 + cw / 2 + k * cw);
      if (!inTent(x, y, .8)) break;
      if (!clearOf(x, y, .8) || poles.some((p) => Math.hypot(p[0] - x, p[1] - y) < 1.4)) continue;
      items.push({ t: 'chair', x, y });
    }
  } else {
    // every free spot on a staggered grid, then the ones nearest the dance floor (or the middle) win, so the room fills from its heart outwards
    const F = FURN[style]; need = Math.ceil(g / F.per);
    const dy = F.step * .866, nRows = Math.max(1, Math.floor((w - 2 - 2 * F.keep) / dy) + 1), y0 = cy - (nRows - 1) * dy / 2;
    const cand = [];
    for (let r = 0; r < nRows; r++) {
      const y = y0 + r * dy, off = (r % 2) * F.step / 2;
      for (let x = F.keep + .6 + off; x < l; x += F.step) {
        if (!inTent(x, y, F.keep) || !clearOf(x, y, F.keep - 1) || poles.some((p) => Math.hypot(p[0] - x, p[1] - y) < F.r + 1.6)) continue;
        cand.push({ t: style, x, y, d: Math.hypot((x - mid) * .8, y - cy) });
      }
    }
    items = cand.sort((a, b) => a.d - b.d).slice(0, need);
  }
  return { w, l, peaks, cap, poles, zones, items, placed: items.length, need, fits: zonesOk && items.length >= need };
}
export function sizeTent(g, style = 'seated', ex = []) {
  let lay = null;
  for (const [w, l] of SIZES) { lay = layout(w, l, g, style, ex); if (lay.fits) break; }
  return { ...lay, area: lay.w * lay.l };
}
export const M = (ft) => (ft * .3048).toFixed(1);
export const fmt = (n) => n.toLocaleString('en-US');

export function planSVG(g, style, ex, unit = 'ft', W = 844, H = 640) {
  const t = sizeTent(g, style, ex);
  const pad = 78, sc = Math.min((W - pad * 2) / t.l, (H - pad * 2) / t.w);
  const X = (ft) => x0 + ft * sc, Y = (ft) => y0 + ft * sc;
  const x0 = (W - t.l * sc) / 2, y0 = (H - t.w * sc) / 2 - 8;
  const ink = '#000', faint = 'rgba(0,0,0,.07)', L = t.l * sc, Wd = t.w * sc, cap = t.cap * sc;
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:static;display:block;font-family:Poppins">`;
  for (let f = -Math.floor(x0 / (10 * sc)) * 10; X(f) <= W; f += 10) s += `<line x1="${X(f)}" y1="0" x2="${X(f)}" y2="${H}" stroke="${faint}"/>`;
  for (let f = -Math.floor(y0 / (10 * sc)) * 10; Y(f) <= H; f += 10) s += `<line x1="0" y1="${Y(f)}" x2="${W}" y2="${Y(f)}" stroke="${faint}"/>`;
  // sailcloth outline: straight sides, elliptical ends; perimeter poles every 10 ft; ridge line and centre poles
  s += `<path d="M${x0 + cap} ${y0} H${x0 + L - cap} A${cap} ${Wd / 2} 0 0 1 ${x0 + L - cap} ${y0 + Wd} H${x0 + cap} A${cap} ${Wd / 2} 0 0 1 ${x0 + cap} ${y0}Z" fill="#fff" stroke="${ink}" stroke-width="1.4" class="ol" pathLength="1"/>`;
  for (let f = t.cap; f <= t.l - t.cap + .1; f += 10) s += `<circle cx="${X(f)}" cy="${y0}" r="1.8" fill="${ink}"/><circle cx="${X(f)}" cy="${y0 + Wd}" r="1.8" fill="${ink}"/>`;
  s += `<line x1="${X(t.poles[0][0])}" y1="${Y(t.w / 2)}" x2="${X(t.poles[t.poles.length - 1][0])}" y2="${Y(t.w / 2)}" stroke="${ink}" stroke-width=".6" stroke-dasharray="1 4"/>`;
  for (const [px, py] of t.poles) s += `<circle cx="${X(px)}" cy="${Y(py)}" r="3.2" fill="${ink}"/><circle cx="${X(px)}" cy="${Y(py)}" r="9" fill="none" stroke="${ink}" stroke-width=".7"/>`;
  for (const z of t.zones) {
    const dn = z.k === 'Dance floor';
    s += `<rect x="${X(z.x)}" y="${Y(z.y)}" width="${z.w * sc}" height="${z.h * sc}" fill="${dn ? 'rgba(214,145,97,.13)' : 'rgba(17,45,80,.06)'}" stroke="${dn ? '#B9774A' : NAVY}" stroke-width="1" ${dn ? '' : 'stroke-dasharray="3 3"'}/>`;
    const vert = !dn && z.w * sc < 70;
    s += `<text ${vert ? `transform="translate(${X(z.x + z.w / 2) + 3.5} ${Y(z.y + z.h / 2)}) rotate(-90)"` : `x="${X(z.x + z.w / 2)}" y="${Y(z.y + z.h / 2) + 3.5}"`} font-size="10" text-anchor="middle" fill="${dn ? '#8E5A36' : NAVY}" letter-spacing=".8">${z.k.toUpperCase()}</text>`;
  }
  for (const it of t.items) {
    const cx = X(it.x), cy = Y(it.y);
    s += `<g class="it" style="animation-delay:${Math.round(60 + cx / W * 520)}ms">`;
    if (it.t === 'seated') { s += `<circle cx="${cx}" cy="${cy}" r="${2.5 * sc}" fill="#fff" stroke="${ink}" stroke-width="1"/>`; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; s += `<circle cx="${cx + Math.cos(a) * 3.45 * sc}" cy="${cy + Math.sin(a) * 3.45 * sc}" r="${Math.max(1.2, .5 * sc)}" fill="${ink}"/>`; } }
    else if (it.t === 'cocktail') s += `<circle cx="${cx}" cy="${cy}" r="${1.3 * sc}" fill="${ink}"/><circle cx="${cx}" cy="${cy}" r="${3.1 * sc}" fill="none" stroke="${ink}" stroke-width=".6" stroke-dasharray="2 2"/>`;
    else s += `<rect x="${cx - .7 * sc}" y="${cy - .7 * sc}" width="${1.4 * sc}" height="${1.4 * sc}" fill="${ink}"/>`;
    s += '</g>';
  }
  if (style === 'ceremony') s += `<text x="${X(t.items.length ? t.items[0].x : t.l / 2) - 6}" y="${Y(t.w / 2) + 3.5}" font-size="9" text-anchor="end" fill="#909090" letter-spacing=".6">AISLE →</text>`;
  // dimensions
  const u = (ft) => (unit === 'ft' ? `${ft} FT` : `${M(ft)} M`);
  const dy = y0 + Wd + 30, dx = x0 - 30;
  s += `<path d="M${x0} ${dy - 6} V${dy + 6} M${x0 + L} ${dy - 6} V${dy + 6} M${x0} ${dy} H${x0 + L}" stroke="${ink}" stroke-width="1"/><rect x="${x0 + L / 2 - 36}" y="${dy - 9}" width="72" height="18" fill="${PAPER}"/><text x="${x0 + L / 2}" y="${dy + 4}" font-size="12" text-anchor="middle" letter-spacing=".5">${u(t.l)}</text>`;
  s += `<path d="M${dx - 6} ${y0} H${dx + 6} M${dx - 6} ${y0 + Wd} H${dx + 6} M${dx} ${y0} V${y0 + Wd}" stroke="${ink}" stroke-width="1"/><rect x="${dx - 9}" y="${y0 + Wd / 2 - 32}" width="18" height="64" fill="${PAPER}"/><text transform="translate(${dx + 4} ${y0 + Wd / 2}) rotate(-90)" font-size="12" text-anchor="middle" letter-spacing=".5">${u(t.w)}</text>`;
  s += `<g transform="translate(${W - 40} 40)"><circle r="14" fill="none" stroke="${ink}" stroke-width=".8"/><path d="M0 -10 L4 4 L0 1 L-4 4Z" fill="${ink}"/><text y="30" font-size="10" text-anchor="middle">N</text></g>`;
  s += `<g transform="translate(24 ${H - 26})"><rect width="${20 * sc}" height="4" fill="${ink}"/><rect x="${10 * sc}" width="${10 * sc}" height="4" fill="#fff" stroke="${ink}" stroke-width=".8"/><text y="18" font-size="10">0</text><text x="${20 * sc}" y="18" font-size="10" text-anchor="end">${unit === 'ft' ? '20 FT' : '6 M'}</text></g>`;
  if (!t.fits) s += `<text x="${W / 2}" y="${H - 22}" font-size="11" text-anchor="middle" fill="${NAVY}" letter-spacing=".6">LARGER THAN OUR LARGEST SAILCLOTH · A PLANNER WILL DRAW A CLEAR-SPAN FOR YOU</text>`;
  s += `</svg>`;
  return { svg: s, t };
}
