/* CUMULO · The Descent — the site (DRIBB-1332).
   One fixed 1440 x 900 stage scaled to the window, laid out like the storyboard frames, in Luxury Places' exact type (Poppins).
   Lenis smooth scroll plus a second damping layer; each section is a scene whose every value is set from the scroll position u (in
   screens), so every entrance also plays backwards as an exit. The descent is a WebGL canvas (js/hero.js). The section folds carry no
   cloud (2026-12-12): each section slides up from below over the last, or fades onto it. The footer's cloud sea keeps its veils. */
import { clamp, lerp, seg, sm, ease, out3 } from './util.js?v=1';
import { sizeTent, M, fmt } from './tent.js?v=1';
import { sheetSVG } from './sheet.js?v=24';
import { createHero, HEAD, camZ, CAM, CLOUD_SPRITES } from './hero.js?v=15';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], E = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const NAVY = '#8E6A3C', NIGHT = '#0A0D14', PAPER = '#F0F0F0';
const IV = 12, PH = (n) => `img/ph/${n}.jpg?v=${IV}`, CLS = (n) => `img/cl/v3-${n}.webp?v=${IV}`;
const T = (cls, x, y, html, st = '', at = '') => `<div class="${cls}" ${at} style="left:${x}px;top:${y}px;${st}">${html}</div>`;
const IM = (src, x, y, w, h, pos = '50% 50%', st = '', at = '') => `<img ${at} src="${src}" alt="" draggable="false" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;object-fit:cover;object-position:${pos};${st}">`;
const LN = (cls, x, y, txt, h, st = '', at = '') => `<div class="mk" ${at} style="left:${x}px;top:${y}px;height:${h}px;${st}"><div class="ln ${cls}">${txt}</div></div>`;
/* write a style only when it changed */
const css = (el, o) => { const c = (el._c ||= {}); for (const k in o) if (c[k] !== o[k]) { el.style[k] = o[k]; c[k] = o[k]; } };
const MARK = (w = 38) => `<svg width="${w}" height="${Math.round(w * .62)}" viewBox="0 0 48 30" style="display:block"><path d="M2 28 Q9 25 12 7 Q16 22 24 3 Q32 22 36 7 Q39 25 46 28" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="M1 28.4h46" stroke="currentColor" stroke-width="1.25"/></svg>`;
$$('.mark').forEach((m) => { m.innerHTML = MARK(m.closest('#load') ? 46 : 38); });

/* ---------- the button: a sailcloth roofline, three peaks like the mark with the canvas sagging between them ---------- */
function peakClip(tb, sag) {
  const P = [[0, tb], [25, tb - 6 * tb / 9], [50, 0], [75, tb - 6 * tb / 9], [100, tb]], pts = [];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 8; k++) { const t = k / 8, [x1, y1] = P[i], [x2, y2] = P[i + 1]; pts.push(`${(x1 + (x2 - x1) * t).toFixed(2)}% ${(y1 + (y2 - y1) * t + sag * 4 * t * (1 - t)).toFixed(2)}px`); }
  pts.push(`100% ${tb}px`, '100% 100%', '0 100%'); return `polygon(${pts.join(',')})`;
}
document.documentElement.style.setProperty('--c', peakClip(10, 4.5)); document.documentElement.style.setProperty('--ch', peakClip(14, 6.5));
const PEAK = (label, { href = '#', cls = '', st = '', at = '' } = {}) => `<a class="bp ${cls}" href="${href}" ${at} style="${st}"><span>${label}</span></a>`;   // label only: no arrow, no count (round 9)
/* round 10: the small secondary button (a hairline frame that fills on hover), for cards and quiet actions; 'wt' on dark */
const SB = (label, { href = '#', cls = '', st = '', at = '' } = {}) => `<a class="bs sm ${cls}" href="${href}" ${at} style="${st}"><span>${label}</span></a>`;
/* round 10: every icon on the site is a Lucide icon (lucide.dev, ISC), drawn inline at a 1.5 stroke */
const IC = { left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', minus: '<path d="M5 12h14"/>', plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', down: '<path d="m6 9 6 6 6-6"/>' };
const LU = (k, sz = 16, sw = 1.5) => `<svg class="lu" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;

/* ---------- veils ---------- */
const AR = { ve0: 760 / 1400, ve1: 760 / 1400, ve2: 760 / 1400, ve3: 760 / 1400, ve4: 760 / 1400, vh: 700 / 1600, wi0: 361 / 543, wi1: 373 / 659, wi3: 344 / 616 };
/* a veil placed in a scene (centre x, y, width); it drifts at rest by amp px */
const VEIL = (s, x, y, w, { r = 0, c = '255,255,255', a = .8, b = 10, amp = 26, cls = '' } = {}) => {
  const h = Math.round(w * AR[s]);
  return `<div class="vl ${cls}" data-r="${r}" data-amp="${amp}" style="left:${Math.round(x - w / 2)}px;top:${Math.round(y - h / 2)}px;width:${w}px;height:${h}px;-webkit-mask-image:url(${CLS(s)});mask-image:url(${CLS(s)});background:rgba(${c},${a});-webkit-backdrop-filter:blur(${b}px);backdrop-filter:blur(${b}px);transform:rotate(${r}deg)"></div>`;
};
let time = 0;
const rise = (els, u, a, d = .3, stg = .045) => els.forEach((el, i) => { const e = out3(seg(u, a + i * stg, a + i * stg + d)); css(el, { transform: `translate3d(0,${((1 - e) * 110).toFixed(2)}%,0)` }); });
const fadeUp = (els, u, a, d = .3, stg = .04, dy = 22) => els.forEach((el, i) => { const e = out3(seg(u, a + i * stg, a + i * stg + d)); css(el, { opacity: e.toFixed(3), transform: `translate3d(0,${((1 - e) * dy).toFixed(1)}px,0)`, visibility: e > .01 ? 'visible' : 'hidden' }); });

/* ---------- fog folds (2026-12-12), after stillform.homes: the incoming section brings its own mist ----------
   Two smoky bands (img/fog, made by tools/fog/fog.py), tinted to the incoming section's exact colour, rise at two speeds over the
   page that is leaving and thicken into that colour. Inside the incoming scene the order is: its background (.sbg, hidden until the
   mist is solid), the mist, then its content (shown once the mist has risen), so the switch to the real background is invisible. */
const FOGC = { paper: PAPER, night: NIGHT, white: '#F7F7F6' };
const FOG = (t) => `<div class="fogf">${['back', 'front'].map((b) => `<div class="fgl"><img src="img/fog/${t}-${b}.webp?v=3" alt=""><i style="background:${FOGC[t]}"></i></div>`).join('')}</div>`;
const smo = (k) => k * k * (3 - 2 * k);
function fogFold(sc, u, a, b) {
  const f = sc._fog ||= { el: sc.querySelector('.fogf'), L: [...sc.querySelectorAll('.fgl')], bg: [...sc.querySelectorAll('.sbg')] };
  const k = seg(u, a, b), hb = VW * .625, hf = VW * .382;
  // compact fold (2026-12-13, measured on stillform.homes): each band is smoky only in its upper part and the flat tint below it,
  // and both bands turn solid on nearly the same line, so the soft edge is about 40% of the window, never most of it.
  // The solid line rises steadily from below the window and has passed its top by k .7; the front band trails a little, then meets it
  const p = k / .7, sb = VY + VH + .5 * hb - (VH + .5 * hb + 30) * p, sf = sb + 70 * clamp(1 - p, 0, 1);
  // from .7 the mist covers the whole window: the section's own background switches on under it, then the mist thins away,
  // so a photo background comes up through it instead of popping in when the mist goes
  const thin = 1 - sm(.8, 1, k);
  css(f.L[0], { transform: `translate3d(0,${(sb - .52 * hb).toFixed(1)}px,0)`, opacity: (sm(0, .26, k) * thin).toFixed(3) });
  css(f.L[1], { transform: `translate3d(0,${(sf - .82 * hf).toFixed(1)}px,0)`, opacity: (sm(.04, .3, k) * thin).toFixed(3) });
  css(f.el, { visibility: k > 0 && k < 1 ? 'visible' : 'hidden' });
  const solid = k >= 1 ? 1 : sm(.7, .79, k); f.bg.forEach((el) => css(el, { opacity: (solid * (+el.dataset.o || 1)).toFixed(3) }));   // data-o: a layer's own resting opacity (the grain)
  return k;
}

// a plain curtain (2026-12-13): the next page slides up over the last one, no mist (into the testimonials and into the footer)
function slideFold(sc, u, a, b, lift = 0) {
  const f = sc._fog ||= { el: sc.querySelector('.fogf'), L: [...sc.querySelectorAll('.fgl')], bg: [...sc.querySelectorAll('.sbg')] };
  f.bg.forEach((el) => css(el, { opacity: (+el.dataset.o || 1).toFixed(3) })); if (f.el) css(f.el, { visibility: 'hidden' });
  const ty = (1 - smoother(seg(u, a, b))) * (VH + 40) + lift;
  css(sc, { transform: `translate3d(0,${ty.toFixed(1)}px,0)` });
}

const PH2 = (n) => `img/ph/2x/${n}.jpg?v=${IV}`;   // 2x sharpened copies, for photos shown larger than the 1536px originals

/* ---------- the page in screens ---------- */
const TOTAL = 22.6;   // round 8: the footer now rises on a fog bank over the enquiry, so the page is shorter
const GO = { '#top': 0, '#foundation': 4.3, '#occasions': 7.7, '#planner': 11.0, '#venues': 14.1, '#words': 17.6, '#enquire': 20.7, '#foot': TOTAL };
/* the plan the visitor builds: the hero calculator, the planner and the enquiry all share it */
const PL = { g: 130, style: 'ceremony', ex: ['bar', 'stage', 'lounge'], unit: 'ft' };   // round 10j: the user's chosen default: a ceremony with stage, lounge and bar

/* ---------- stage ---------- */
const stage = E('stage'), root = document.documentElement, nav = E('nav'), navBtn = E('navBtn'), fx = E('fx');
let W = innerWidth, H = innerHeight, S = 1, DPR = 1, VX = 0, VY = 0, VW = 1440, VH = 900;
const SC = {};
function scene(id, from, to, html, cls = 'sc') { const el = document.createElement('div'); el.className = cls; el.id = 's-' + id; el.innerHTML = html; stage.insertBefore(el, fx); SC[id] = { el, from, to, on: false }; return el; }
const IN = (html) => `<div class="in">${html}</div>`;

/* ======================================================================================================
   01 THE DESCENT: the tent small in the meadow, the heading on a light shade of cloud; the camera drops straight onto the tent
   ====================================================================================================== */
scene('hero', 0, 3.95, `
  <canvas id="hcv" class="full"></canvas>
  <div class="full" id="htop" style="background:linear-gradient(180deg,rgba(10,13,20,.34) 0%,rgba(10,13,20,0) 22%)"></div>
  <div class="ab" id="hhead" style="left:0;top:0;width:1440px;height:900px">
    ${LN('d68 hl', 0, 588, 'Thoughtfully', 75, 'width:1440px;text-align:center;color:#fff')}
    ${LN('d68 hl', 0, 663, 'built spaces', 75, 'width:1440px;text-align:center;color:#fff')}
    ${LN('b16 hl', 0, 754, 'Sailcloth tents for coast and country, raised since 2009.', 24, 'width:1440px;text-align:center;color:rgba(255,255,255,.94)')}
    <div class="ab" id="hbtn" style="left:720px;top:800px">${PEAK('Plan your tent', { href: '#planner' })}</div>
  </div>
  <div class="full" id="hshade" style="background:linear-gradient(0deg,rgba(10,13,20,.5) 0%,rgba(10,13,20,0) 34%);opacity:0"></div>
  <div class="ab" id="hland" style="left:0;top:0;width:1440px;height:900px;opacity:0;visibility:hidden">
    <div class="ab gA" id="calc" style="left:16px;top:692px;width:440px;height:192px"></div>
    ${T('l12 wt', 1424, 806, 'Alder Wood · private estate', 'transform:translateX(-100%);opacity:.7')}
    ${T('b16 wt', 1424, 832, '180 guests under one sailcloth, 55 × 95 ft', 'transform:translateX(-100%);white-space:nowrap')}
  </div>`);
const hcv = E('hcv'), hhead = E('hhead'), hbtn = E('hbtn'), hland = E('hland'), hshade = E('hshade'), htop = E('htop'), HL = $$('#hhead .hl');
/* the calculator: one panel of smoked glass over the photo (2026-12-12, idea A): the guests and a ruler on the left, the tent on the right */
const STYLE_NAME = { seated: 'Seated dinner', cocktail: 'Cocktail', ceremony: 'Ceremony' };
const CTICKS = 0 && Array.from({ length: 39 }, (_, i) => `<i class="ctk ${i % 5 === 3 ? 'mj' : ''}" style="left:${(i * 10 / 380 * 248).toFixed(1)}px;height:${i % 5 === 3 ? 12 : 6}px"></i>`).join('');
function calcHTML() {
  // round 10: the user found the card busy: two short columns, no ruler, no units, a small secondary button
  const t = sizeTent(PL.g, PL.style, PL.ex), ft = PL.unit === 'ft', dim = ft ? `${t.w} × ${t.l}` : `${M(t.w)} × ${M(t.l)}`;
  return `<div class="bg"></div><div class="sh"></div><div class="gr grain2"></div><div class="ln1"></div>
    ${T('l12', 20, 20, 'Guests', 'opacity:.7')}
    ${T('cnum', 20, 46, PL.g, 'width:140px')}
    <button class="cq" data-cg="-10" style="left:20px;top:140px" aria-label="Fewer guests">${LU('minus', 14)}</button><button class="cq" data-cg="10" style="left:54px;top:140px" aria-label="More guests">${LU('plus', 14)}</button>
    <div style="left:184px;top:20px;width:1px;height:152px;background:rgba(255,255,255,.16)"></div>
    ${T('l12', 208, 20, 'Your tent', 'opacity:.7')}
    ${T('cnum', 208, 46, `${dim}<span class="l12" style="margin-left:8px;letter-spacing:0">${ft ? 'Ft' : 'M'}</span>`, dim.length > 8 ? 'font-size:26px' : '')}
    ${T('l12', 208, 88, `${fmt(ft ? t.area : Math.round(t.area * .0929))} ${ft ? 'sq ft' : 'm²'}&nbsp;&nbsp;·&nbsp;&nbsp;${STYLE_NAME[PL.style]}`, 'opacity:.7')}
    ${SB('Discuss this setup', { href: '#enquire', cls: 'wt', st: 'left:208px;top:140px' })}`;
}
let HERO = null, HIMG = {};
function heroUpdate(u) {
  const p = seg(u, 0, 2.4), q = seg(u, 3.0, 3.9), ie = out3(introT);
  HERO.draw({ p, q, t: time, mx: PT.sx, my: PT.sy, intro: ie, v: UV, mist: false });
  css(SC.hero.el, { transform: `translate3d(0,${(-50 * ease(seg(u, 3.0, 3.85))).toFixed(1)}px,0)` });   // it settles back while the foundation's mist rises over it
  // the heading rides its cloud: the deck under it is the cloud closest to the lens, so it slides away first and takes the words
  // with it. Its layout is where it sat on the deck in the reference frame (window 1644 x 957), so it is measured from there.
  const c = HERO.cover(), rc = HERO.refC, P = HERO.cloudPos(HEAD, camZ(p), p, PT.sx, PT.sy), X0 = CAM.cx + HEAD.x, Y0 = CAM.cy + HEAD.y;
  const dx = (720 + (P.X - 720) * c) - (720 + (X0 - 720) * rc), dy = (450 + (P.Y - 450) * c) - (450 + (Y0 - 450) * rc) + 270 * (rc - 1);
  // the words dissolve with their cloud: they swell, soften and fade as it spreads, never before
  const o1 = 1 - sm(.15, .55, P.n), bl = 16 * sm(.08, .55, P.n), ks = Math.pow(P.S, .45) * (1 + .3 * P.d);
  css(hhead, { transform: `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${ks.toFixed(4)})`, transformOrigin: '720px 690px', opacity: o1.toFixed(3),
    filter: bl > .2 ? `blur(${bl.toFixed(1)}px)` : 'none', visibility: o1 > .01 && dy < 520 ? 'visible' : 'hidden' });
  // on arrival the lines rise one after another, then the button
  const it = introT * 2.4;
  HL.forEach((el, i) => { const e = out3(clamp((it - .45 - i * .14) / .9)); css(el, { transform: `translate3d(0,${((1 - e) * 110).toFixed(1)}%,0)` }); });
  const eb = out3(clamp((it - .95) / .8)); css(hbtn, { opacity: eb.toFixed(3), transform: `translate3d(-50%,${((1 - eb) * 16).toFixed(1)}px,0)` });
  // landed: the calculator bottom left, the place bottom right, all clear of the tent; the mist takes them away
  const oe = sm(.86, .96, p) * (1 - sm(0, .4, q));
  css(hshade, { opacity: oe.toFixed(3) });
  css(hland, { opacity: oe.toFixed(3), visibility: oe > .01 ? 'visible' : 'hidden', transform: `translate3d(0,${(26 * (1 - sm(.86, .96, p)) - 90 * sm(0, .5, q)).toFixed(1)}px,0)` });
  css(htop, { opacity: (1 - sm(.25, .6, q)).toFixed(3) });
}

/* ======================================================================================================
   02 THE FOUNDATION: two halves on one grid; the heading and the three numbers share one line, the card turns in place through the four build stages
   ====================================================================================================== */
const BUILD = [['Walk the site', 'top-event', 'We walk your lawn with you and peg out where every pole will stand.'], ['Draw it', 'close-sketch', 'The tent is drawn to scale on your site plan, so what you approve is what stands.'],
  ['Raise it', 'close', 'One crew raises it in a day: poles, canvas, floor and light.'], ['Light it', 'night', 'Lit by six, gone by Monday, and the lawn left as we found it.']];
const WHEN = ['30 days before', '21 days before', 'The day before', 'On the day'];
const FSTAT = [['17', 'Years on lawns'], ['1,400', 'Events raised'], ['0', 'Lawns left marked']];
scene('found', 3.0, 7.35, `
  <div class="full sbg" style="background:${PAPER}"></div>${FOG('paper')}
  <div class="ab" id="fline" style="left:720px;top:112px;width:1px;height:704px;background:rgba(0,0,0,.08);transform-origin:50% 0"></div>
  ${LN('d56 fl1', 16, 150, 'Built to stand', 62)}
  ${FSTAT.map(([n], i) => LN('d56 fl1', 752 + i * 224, 150, n, 62, 'width:208px')).join('')}
  ${FSTAT.map(([, l], i) => T('l12 fu', 752 + i * 224, 218, l, 'color:#909090')).join('')}
  <div class="rule fr" style="left:752px;top:264px;width:672px;transform-origin:0 50%"></div>
  ${T('b14 fu', 16, 252, 'We build tailored tented spaces for the property, the occasion and the vision behind it.', 'width:300px')}
  ${T('b14 fu', 352, 252, 'Sailcloth, clear-span and stretch tents, with floors, light and climate, from one team.', 'width:300px')}
  ${PEAK('Our story', { href: '#words', cls: 'fu', st: 'left:16px;top:340px' })}
  ${BUILD.map(([s], i) => `<div class="rule fr" style="left:16px;top:${640 + i * 44}px;width:688px;transform-origin:0 50%"></div>` + T('l12 frow fu2', 16, 652 + i * 44, `0${i + 1}&nbsp;&nbsp;&nbsp;${s}`) + T('l12 frow2 fu2', 504, 652 + i * 44, WHEN[i], 'width:200px;text-align:right;color:#909090')).join('')}
  <div class="rule fr" style="left:16px;top:816px;width:688px;transform-origin:0 50%"></div>
  <div class="ab" id="fcard" style="left:752px;top:396px;width:312px;height:420px">
    <div class="ab" id="fcf" style="left:0;top:0;width:312px;height:420px;overflow:hidden;border-radius:2.08px">
      ${BUILD.map(([, img], i) => `<div class="ab fwin" style="left:0;top:0;width:312px;height:420px;overflow:hidden;visibility:${i ? 'hidden' : 'visible'}">${IM(PH(img), 0, 0, 312, 420, '50% 50%', 'will-change:transform', 'class="fimg"')}</div>`).join('')}
    </div>
  </div>
  ${T('l12', 1096, 740, '', '', 'id="fcap"')}
  ${T('b14', 1096, 766, '', 'width:300px', 'id="ftxt"')}
`);
const FL1 = $$('#s-found .ln.fl1'), FL2 = $$('#s-found .ln.fl2'), FU = $$('#s-found .fu'), FU2 = $$('#s-found .fu2'), FR = $$('#s-found .fr'), FROW = $$('#s-found .frow'), FROW2 = $$('#s-found .frow2');
const fcard = E('fcard'), fcf = E('fcf'), FWIN = $$('#s-found .fwin'), FIMG = $$('#s-found .fimg'), fcap = E('fcap'), ftxt = E('ftxt'), fline = E('fline');
let fk = -1;
function foundUpdate(u) {
  // the heading and the numbers rise together on one line; then the copy, the steps and the card
  rise(FL1, u, 3.72, .34, .05); rise(FL2, u, 3.98, .3, .05); fadeUp(FU, u, 3.95, .32, .04); fadeUp(FU2, u, 4.05, .3, .025, 12);
  css(fline, { transform: `scaleY(${out3(seg(u, 3.7, 4.3)).toFixed(3)})` });
  FR.forEach((el, i) => css(el, { transform: `scaleX(${out3(seg(u, 3.9 + i * .04, 4.3 + i * .04)).toFixed(3)})` }));
  // round 10n (the user: like the venues): no flip. Each next stage wipes in from the right over the one before, its edge a
  // clean mask moving left, the photo settling from a light zoom and drifting with the edge, the way the venue photos change
  const p = seg(u, 4.0, 6.4) * 3, kk = Math.min(2, Math.floor(p)), f = smoother(clamp((p - kk - .2) / .6, 0, 1)), pe = kk + f;
  const ec = out3(seg(u, 3.85, 4.25));
  css(fcard, { transform: `translate3d(0,${(40 * (1 - ec)).toFixed(1)}px,0)`, opacity: ec.toFixed(3) });
  FWIN.forEach((w, i) => {
    const r = i === 0 ? 1 : clamp(pe - (i - 1), 0, 1), cut = 312 * (1 - r), next = i < 3 ? clamp(pe - i, 0, 1) : 0;
    css(w, { clipPath: i && r < 1 ? `inset(0 0 0 ${cut.toFixed(1)}px)` : 'none', visibility: r > 0 && next < 1 ? 'visible' : 'hidden' });
    css(FIMG[i], { transform: `translate3d(${(-24 * (1 - r) + cut * .16 - 12 * next).toFixed(1)}px,0,0) scale(${(1 + .1 * (1 - r)).toFixed(4)})`, transformOrigin: '30% 50%' });
  });
  const k = Math.round(pe), tw = 1 - Math.min(1, Math.abs(pe - k) * 2.4);   // the caption swaps while the edge is mid-way
  css(fcap, { opacity: ec.toFixed(3) }); css(ftxt, { opacity: (tw * ec).toFixed(3) });
  if (k !== fk) { fk = k; fcap.innerHTML = `0${k + 1}/04&nbsp;&nbsp;${BUILD[k][0]}`; ftxt.textContent = BUILD[k][2]; FROW.forEach((el, i) => css(el, { color: i === k ? '#000' : 'rgba(0,0,0,.38)' })); FROW2.forEach((el, i) => css(el, { color: i === k ? '#000' : '#909090' })); }
  // in: paper mist rises over the landed hero and becomes this page; out: it settles back while the night mist rises over it
  fogFold(SC.found.el, u, 3.0, 3.85);
  css(SC.found.el, { transform: `translate3d(0,${(-50 * ease(seg(u, 6.5, 7.3))).toFixed(1)}px,0)` });
}

/* ======================================================================================================
   03 EVERY OCCASION: the page turns to dusk; numbered cards rise out of a bank of cloud, the title riding between the centre rows
   ====================================================================================================== */
// [number, name, photo, crop, count, zoom]: the third row (2026-12-13) zooms into other parts of the photos, so no frame repeats;
// 007 no longer uses the hero's photo, and 011 (the card that opens into the ascent) is a new straight-down evening view
const OCC = [['001', 'Weddings', 'interior', '50% 40%', 9], ['002', 'Corporate', 'corporate', '50% 45%', 7], ['003', 'Private', 'private', '50% 45%', 6], ['004', 'Coastal', 'coast', '50% 50%', 4],
  ['005', 'Garden parties', 'close', '40% 55%', 5], ['006', 'Night receptions', 'night', '50% 60%', 3], ['007', 'Riverside', 'top-mid', '45% 50%', 8], ['008', 'Festivals', 'aerial', '50% 45%', 2],
  ['009', 'Family days', 'private', '6% 82%', 5, 1.9], ['010', 'Long tables', 'interior', '66% 88%', 6, 1.8], ['011', 'Evening lawns', 'top-close-sq', '50% 50%', 4, 1.0001], ['012', 'Launches', 'corporate', '88% 60%', 3, 1.7]];
const OASC = 10;   // the card that opens into the ascent
const OCX = [16, 400, 784, 1168], OS = 256;   // 256px cards with 128px gutters (was 272 / 104: the user found it busy)
const occV = (u) => -.1 + 1.394 * seg(u, 6.7, 9.6);   // a touch quicker: three rows pass in the same scroll
/* where each card is at a given point of the grid: the centre pair moves at 1x and carries the title; the outer columns run faster */
function occPos(v) {
  const A = 300 - 900 * v, c0 = 360 - 1050 * v, c3 = 520 - 1150 * v;
  return { A, at: [[OCX[0], c0], [OCX[1], A], [OCX[2], A], [OCX[3], c3], [OCX[0], c0 + 520], [OCX[1], A + 660], [OCX[2], A + 660], [OCX[3], c3 + 520],
    [OCX[0], c0 + 1040], [OCX[1], A + 1220], [OCX[2], A + 1220], [OCX[3], c3 + 1040]] };
}
scene('occ', 6.45, 9.98, IN(`
  <div class="full ext sbg" style="background:${NIGHT}"></div>
  <img class="full ext sbg" src="${PH('night')}" alt="" style="object-fit:cover;object-position:50% 70%;filter:brightness(.28) saturate(.7)">
  <div class="full ext sbg" style="background:linear-gradient(180deg,rgba(9,12,19,.72) 0%,rgba(9,12,19,.38) 46%,rgba(9,12,19,.5) 100%)"></div>
  ${FOG('night')}
  ${OCC.map(([n, t, img, pos, c, z = 1], i) => `<div class="ab oc" data-i="${i}" style="left:0;top:0;width:${OS}px;height:${OS + 26}px">
     ${T('l12 wt', 0, 0, `<span style="opacity:.55;margin-right:18px">${n}</span>${t}`)}
     <div class="ab" style="left:0;top:26px;width:${OS}px;height:${OS}px;overflow:hidden;border-radius:2.08px"><div class="ab" style="left:0;top:0;width:${OS}px;height:${OS}px;transform:scale(${z});transform-origin:${pos}">${IM(z > 1 ? PH2(img) : PH(img), 0, 0, OS, OS, pos, '', 'class="ocimg"')}</div></div>
     ${SB(`View ${t.toLowerCase()}`, { cls: 'wt ocb', href: '#planner', st: `left:12px;top:${OS - 20}px` })}
   </div>`).join('')}
  <div class="ab" id="otitle" style="left:0;top:0;width:1440px;height:200px">
    ${LN('d56 wt ot', 0, 0, 'Tents for every', 62, 'width:1440px;text-align:center')}${LN('d56 wt ot', 0, 61.6, 'occasion', 62, 'width:1440px;text-align:center')}
    <div class="ab" id="obtn" style="left:720px;top:144px;transform:translateX(-50%)">${PEAK('All tents', { cls: 'wh', href: '#planner' })}</div>
  </div>
`), 'sc msc bt');
const OCS = $$('#s-occ .oc'), otitle = E('otitle'), OT = $$('#s-occ .ln.ot'), obtn = E('obtn');
let occHov = -1;
OCS.forEach((el, i) => { el.addEventListener('pointerenter', () => { occHov = i; }); el.addEventListener('pointerleave', () => { if (occHov === i) occHov = -1; }); });   // one calm background now: no per-card swap
function occUpdate(u) {
  const gate = sm(.62, .95, fogFold(SC.occ.el, u, 6.5, 7.3));   // night mist rises over the foundation; the cards come once it has
  const v = occV(u), { A, at } = occPos(v), showAsc = u < ASC0;
  OCS.forEach((el, i) => {
    // a card stays whole until it reaches the top of the window, then dissolves as it leaves (not from the middle of the screen)
    const [x, y] = at[i], o = ((i === OASC && !showAsc) ? 0 : sm(VY - OS * .8, VY + 40, y)) * gate;
    css(el, { transform: `translate3d(${x}px,${(y - 26).toFixed(1)}px,0)`, opacity: o.toFixed(3), visibility: o > .005 && y < 940 ? 'visible' : 'hidden' });
  });
  // the title rises out of the bank between the centre rows and leaves into the dusk mist at the top
  const ty = A + 344;
  css(otitle, { transform: `translate3d(0,${ty.toFixed(1)}px,0)`, opacity: (sm(VY - 150, VY + 70, ty) * (1 - sm(VY + VH - 240, VY + VH - 110, ty)) * gate).toFixed(3) });
  rise(OT, u, 7.05, .4, .07);
}

/* ======================================================================================================
   03 -> 04 THE ASCENT: the Woodland card opens to full screen, a straight-down view of a tent, and the camera climbs back into
   cloud; in the white, "The view from above"; it clears onto the planner
   ====================================================================================================== */
const ASC0 = 9.45;
/* ======================================================================================================
   04 THE VIEW FROM ABOVE: the Dribbble calculator grown into a planner that draws the tent to scale
   ====================================================================================================== */
const chip = (k, lbl, on, grp) => `<button class="chip ${on ? 'on' : ''}" data-${grp}="${k}">${lbl}</button>`;
/* round 8 (2026-12-13): the left column the user picked from three options (C): a lead line, two short columns, the controls and the
   button; the size moved under the drawing as its caption. The button no longer carries the guest count */
const PCTRL = (y) => `
  ${[0, 40, 80, 120, 160].map((d) => `<div class="rule pu" style="left:16px;top:${y + d}px;width:400px"></div>`).join('')}
  ${T('l12 pu', 16, y + 10, '<span style="color:#909090;margin-right:12px">01</span>Guests')}
  <div class="ab pu" style="left:120px;top:${y + 8}px;width:120px;height:24px">
    <button class="step" data-step="-10" style="left:0;top:0" aria-label="Fewer guests">${LU('minus', 12)}</button>
    ${T('pnum', 24, 0, PL.g, 'width:72px;text-align:center', 'id="pg"')}
    <button class="step" data-step="10" style="left:98px;top:0" aria-label="More guests">${LU('plus', 12)}</button>
  </div>
  ${T('l12 pu', 16, y + 50, '<span style="color:#909090;margin-right:12px">02</span>Gathering')}
  <div class="ab pu row" id="pstyle" style="left:120px;top:${y + 49}px"></div>
  ${T('l12 pu', 16, y + 90, '<span style="color:#909090;margin-right:12px">03</span>Extras')}
  <div class="ab pu row" id="pex" style="left:120px;top:${y + 89}px"></div>
  ${T('l12 pu', 16, y + 130, '<span style="color:#909090;margin-right:12px">04</span>Units')}
  <div class="ab pu row" style="left:120px;top:${y + 129}px"><span class="row" id="punit"></span></div>`;
const PBOXL = 'calc(720px + (var(--vx) + var(--vw) - 1260px) / 2)';
const PLEFT = `${T('t20 pu', 16, 292, 'Tell us who is coming,<br>and how they will gather.', 'line-height:26px;font-weight:300')}
  ${T('b14 pu', 16, 368, 'Every guest needs room to sit, to stand and to dance. We size the tent from your list, never from a brochure.', 'width:192px;color:rgba(0,0,0,.6)')}
  ${T('b14 pu', 224, 368, 'The drawing redraws to scale as you go, so you see where each table stands before a stake goes in.', 'width:192px;color:rgba(0,0,0,.6)')}
  ${PCTRL(564)}
  <div class="ab pu" id="pgo" style="left:16px;top:759px"></div>
  <div class="ab pu" style="left:${PBOXL};top:776px;width:540px;display:flex;justify-content:space-between;align-items:baseline"><span class="pres" id="pdim" style="position:relative"></span><span class="l12" id="pmeta" style="color:#909090"></span></div>`;
scene('plan', 10.4, 13.95, `
  <div class="full" style="background:${PAPER}"></div>
  <div class="ab" id="ppan" style="left:720px;top:var(--vy);width:calc(var(--vx) + var(--vw) - 720px);height:var(--vh);background:#F7F7F6"></div>
  ${LN('d56 pl1', 16, 140, 'Size your', 62)}${LN('d56 pl1', 16, 201.6, 'tent to scale', 62)}
  ${PLEFT}
  <div class="ab pu" id="pbox" style="left:${PBOXL};top:140px;width:540px;height:616px;background:#FCFCFB"></div>
`);
const PL1 = $$('#s-plan .ln.pl1'), PU = $$('#s-plan .pu'), pbox = E('pbox');
let shown = { g: PL.g, w: 0, l: 0 };
function renderPlan(anim = false) {
  const t = sizeTent(PL.g, PL.style, PL.ex), ft = PL.unit === 'ft';
  E('pstyle').innerHTML = chip('seated', 'Seated dinner', PL.style === 'seated', 'style') + chip('cocktail', 'Cocktail', PL.style === 'cocktail', 'style') + chip('ceremony', 'Ceremony', PL.style === 'ceremony', 'style');
  E('pex').innerHTML = chip('bar', 'Bar', PL.ex.includes('bar'), 'ex') + chip('stage', 'Stage', PL.ex.includes('stage'), 'ex') + chip('lounge', 'Lounge', PL.ex.includes('lounge'), 'ex');
  E('punit').innerHTML = chip('ft', 'Ft', ft, 'unit') + chip('m', 'M', !ft, 'unit');
  E('pgo').innerHTML = PEAK('Discuss this setup', { href: '#enquire', st: 'position:relative' });
  const area = `${fmt(ft ? t.area : Math.round(t.area * .0929))} ${ft ? 'sq ft' : 'm²'}`;
  E('pmeta').textContent = `Sailcloth · ${t.peaks} peaks · ${area}`;
  const { svg } = sheetSVG(PL.g, PL.style, PL.ex, PL.unit, 540, 616), old = pbox.querySelector('svg');
  // the size counts up to its new value; the plan crossfades and its tables come in from left to right
  const to = { g: PL.g, w: t.w, l: t.l }, draw = () => { E('pg').textContent = Math.round(shown.g); const w = Math.round(shown.w), l = Math.round(shown.l); const dim = ft ? `${w} × ${l}` : `${M(w)} × ${M(l)}`; if (E('pdim')) E('pdim').innerHTML = `${dim}<span class="l12" style="margin-left:8px;letter-spacing:0">${ft ? 'Ft' : 'M'}</span>`; };
  if (anim) gsap.to(shown, { ...to, duration: .6, ease: 'power2.out', onUpdate: draw }); else { Object.assign(shown, to); draw(); }
  const holder = document.createElement('div'); holder.innerHTML = svg; const nsv = holder.firstChild;
  if (old && anim) { nsv.classList.add('q'); nsv.style.cssText += ';position:absolute;left:0;top:0;opacity:0'; pbox.appendChild(nsv); const olds = $$('svg', pbox).filter((x) => x !== nsv); requestAnimationFrame(() => { nsv.style.opacity = '1'; olds.forEach((x) => { x.style.opacity = '0'; }); }); setTimeout(() => olds.forEach((x) => x.remove()), 340); }   // quick clicks: every older drawing goes
  else { pbox.innerHTML = ''; nsv.style.cssText += ';position:absolute;left:0;top:0'; pbox.appendChild(nsv); }
  E('calc').innerHTML = calcHTML(); formSync();
}
function planUpdate(u) {
  // no rise from below (2026-12-13): the page is already in place under the cloud and fades in from the middle as it clears
  rise(PL1, u, 10.3, .1, .01); fadeUp(PU, u, 10.3, .1, .005, 16);
  const rv = smoother(seg(u, 10.76, 11.08)), R = 1300 * rv, mk = rv < 1 ? `radial-gradient(circle at 720px 450px, #000 ${R.toFixed(0)}px, transparent ${(R + 420).toFixed(0)}px)` : 'none';
  css(SC.plan.el, { opacity: sm(0, .55, rv).toFixed(3), maskImage: mk, webkitMaskImage: mk });
  css(SC.plan.el, { transform: `translate3d(0,${(-50 * ease(seg(u, 13.0, 13.85))).toFixed(1)}px,0)` });
  if (u > 10.86 && !pbox.classList.contains('drawn')) pbox.classList.add('drawn');
  if (u < 10.4 && pbox.classList.contains('drawn')) { pbox.classList.remove('drawn'); $$('svg', pbox).forEach((s) => s.classList.remove('q')); }
}

/* ======================================================================================================
   05 A LITTLE CLOSER TO THE COAST: sea fog rolls in from the left over the plan and clears onto the coast; Fame Estate's office
   section: the headline, a strip of venue photos running up through the middle, and the venue crossing the marker on the right
   ====================================================================================================== */
const VEN = {
  coast: [['Marram Point', 'Saltgrass Bay', 'coast', '30% 50%', 'Sailcloth 44 × 82 · 120 guests'], ['Dune Garden', 'Marram Point', 'private', '50% 45%', 'Pole tent 40 × 60 · 60 guests'],
    ['Harbour Lawn', 'Quay Road', 'aerial', '45% 50%', 'Sailcloth 66 × 111 · 300 guests'], ['Cliff Meadow', 'Gull Head', 'close', '50% 55%', 'Sailcloth 44 × 62 · 90 guests'],
    ['Salt Barn', 'Saltgrass Bay', 'corporate', '50% 45%', 'Clear-span 66 × 131 · 400 guests'], ['Gull Lawn', 'Gull Head', 'night', '50% 60%', 'Sailcloth 55 × 95 · 180 guests'],
    ['Kestle Shore', 'Kestle House', 'interior', '50% 40%', 'Sailcloth 55 × 75 · 150 guests'], ['Quay Green', 'Quay Road', 'top-close', '50% 50%', 'Sailcloth 44 × 82 · 130 guests']],
  country: [['The Riverbend', 'Alder Valley', 'top-mid', '50% 45%', 'Sailcloth 55 × 95 · 180 guests'], ['Alder Wood', 'Private estate', 'top-event', '50% 45%', 'Sailcloth 55 × 95 · 180 guests'],
    ['Walled Garden', 'Kestle House', 'interior', '50% 40%', 'Sailcloth 55 × 75 · 150 guests'], ['Orchard Field', 'Lyle Farm', 'private', '50% 45%', 'Pole tent 40 × 60 · 60 guests'],
    ['Alder Pool', 'Alder Valley', 'top-close', '50% 50%', 'Sailcloth 44 × 82 · 130 guests'], ['Ferne Lawn', 'Ferne Park', 'corporate', '50% 45%', 'Clear-span 66 × 111 · 300 guests'],
    ['Mill Meadow', 'Ferne Park', 'close', '40% 55%', 'Sailcloth 44 × 62 · 90 guests'], ['Long Paddock', 'Lyle Farm', 'aerial', '45% 50%', 'Sailcloth 66 × 131 · 400 guests']] };
const VCOPY = { coast: ['the coast', 'Dunes, beaches, estates and riverbanks. We hold the permits for forty coastal sites and handle every one.', 40], country: ['the country', 'Estates, orchards, walled gardens and river meadows. We know the ground at sixty country sites.', 60] };
const VBLURB = {   // round 8b (2026-12-13): halved at the user's request, about 24 words each
  coast: [
    "A grass headland above the bay, sheltered by the dunes. Guests walk up through the marram at dusk, and the long tables face the water.",
    "A walled lawn behind the marram, small enough for sixty at one table. The flint walls hold the day's warmth, so dinner runs late.",
    "Firm ground by the quay, with room for 300 guests and the fishing boats moored beyond. After dark the masts are lit and the lawn glows.",
    "Wildflowers run to the cliff edge. We stake into the rock, set the tent well back, and on a still evening you hear only the sea.",
    "An old salt store with a hard yard made for a clear-span tent. Trucks reach the door, and power runs from the barn.",
    "A west-facing lawn, so every reception ends with the sun going into the sea and the sailcloth glowing amber like a lamp on the shore.",
    "The house lawn runs down to the water. Caterers work in the old stables, and a jetty at the foot of the garden takes the last boat home.",
    "A village green between the pub and the sea. The parish allows one tent a month, so dates go early and the bar stays open late."
],
  country: [
    "A meadow inside a loop of the river, reached over an old farm bridge. Water on three sides keeps the air cool on the warmest nights.",
    "A clearing in old woodland, the tent set between the trees so the canopy becomes the ceiling. We leave the ground exactly as we found it.",
    "Brick walls on four sides keep the wind off the long tables and hold the evening light, with fruit trees trained along the south wall.",
    "Apple rows on a gentle slope, blossom in May and fruit by September. Guests drift from the ceremony to dinner without leaving the orchard.",
    "A level lawn beside the mill pool, cool on the hottest afternoons. The tent's long side opens to the water, so reflections carry the light inside.",
    "The park's main lawn, level enough for 300 guests. Cars park behind the beech avenue, and the view runs a full mile down to the lake.",
    "A hay meadow by the old mill, cut short the week before you arrive. Mist rises off the mill race just as the band starts.",
    "The farm's largest field, flat from gate to hedge. It takes our biggest frames with ease, for a festival, a harvest supper or a big wedding."
] };
let vset = 'coast', vcur = -1, vL = null;
// santalarch.com's services, to the letter (2026-12-13, second pass): one rule under the nav and one across the middle, joined by the two
// rules of the photo column; the row of names sits on the middle rule and is inked only inside the column; one line of description
// under the rule at the left; the name and count at the bottom right. Nothing else
const VWX = 468, VWW = 504, VWY = 448, VGAP = 200, VTOP = 92;
const VTITLES = (cls) => Array.from({ length: 8 }, () => `<div class="vt ${cls}"></div>`).join('');
scene('coast', 13.0, 17.35, IN(`
  <div class="full ext sbg" style="background:${PAPER}"></div>${FOG('paper')}
  <div class="ab vgh cu" style="left:var(--vx);top:${VTOP}px;width:var(--vw)"></div>
  <div class="ab vgh cu" style="left:var(--vx);top:${VWY}px;width:var(--vw)"></div>
  ${[VWX, VWX + VWW].map((x) => `<div class="ab vgl cu" style="left:${x}px;top:${VTOP}px;height:calc(var(--vy) + var(--vh) - ${VTOP}px)"></div>`).join('')}
  <div class="ab" id="vrow" style="left:0;top:362px;width:1440px;height:62px">${VTITLES('vtd')}</div>
  <div class="ab" id="vrowc" style="left:${VWX}px;top:362px;width:${VWW}px;height:62px;overflow:hidden"><div class="ab" id="vrowi" style="left:-${VWX}px;top:0;width:1440px;height:62px">${VTITLES('vti')}</div></div>
  <div class="ab" id="vwin" style="left:${VWX + 1}px;top:${VWY + 1}px;width:${VWW - 1}px;height:calc(var(--vy) + var(--vh) - ${VWY + 1}px);overflow:hidden">${Array.from({ length: 8 }, (_, i) => `<div class="ab vfi" style="left:0;top:0;width:100%;height:100%;overflow:hidden;z-index:${i + 1};visibility:hidden"><img class="si" src="" alt="" style="position:absolute;left:0;top:0;width:${VWW + 80}px;height:100%;object-fit:cover"></div>`).join('')}</div>
  ${LN('vdesc vd', 16, VWY + 24, '', 300, 'width:420px;white-space:normal')}
  <div class="ab" id="vfoot" style="left:1024px;top:calc(var(--vy) + var(--vh) - 34px);width:400px;height:20px">
    ${LN('l12 vd', 0, 0, '', 20, 'width:332px;text-align:right;color:#000')}${LN('l12 vd', 344, 0, '', 20, 'width:56px;text-align:right;color:#000')}
  </div>
  ${[496, 544, 592].map((y) => `<div class="ab vgh cu" style="left:${VWX + VWW}px;top:${y}px;width:calc(var(--vx) + var(--vw) - ${VWX + VWW}px)"></div>`).join('')}
  ${['Where', 'Tent', 'Guests'].map((k, i) => T('l12 cu', VWX + VWW + 24, 462 + i * 48, k, 'color:#909090')).join('')}
  ${[0, 1, 2].map((i) => LN('l12 vd', VWX + VWW + 144, 462 + i * 48, '', 20, 'width:300px;color:#000')).join('')}
`), 'sc msc fl');
const CU = $$('#s-coast .cu'), SI = $$('#s-coast .si'), VFI = $$('#s-coast .vfi'), VD = $$('#s-coast .vd'),
  VDM = VD.map((el) => el.parentNode), VTD = $$('#s-coast .vtd'), VTI = $$('#s-coast .vti'), vwin = E('vwin'), vrow = E('vrow'), vrowc = E('vrowc');
// where each name starts along the row (its own width plus the gap); a scene off screen is not laid out, so a zero width means: again
function venueMeasure() {
  let x = 0, ok = true; vL = VTD.map((el) => { const at = x, w = el.offsetWidth; if (!w) ok = false; x += (w || el.textContent.length * 38) + VGAP; return at; });
  if (!ok) vL.again = true;
}
function setVenues(k) {
  vset = k;
  VEN[k].forEach(([n, , img, pos], i) => { SI[i].src = PH2(img); SI[i].style.objectPosition = pos; VTD[i].textContent = n; VTI[i].textContent = n; });
  vL = null; vcur = -1; (document.fonts ? document.fonts.ready : Promise.resolve()).then(venueMeasure);
}
function coastUpdate(u) {
  // in: paper mist over the planner, then the photo column opens upward and the row of names slides in from the right; out: a short lift
  const g = sm(.6, .95, fogFold(SC.coast.el, u, 13.0, 13.85));
  css(SC.coast.el, { transform: `translate3d(0,${(-50 * ease(seg(u, 16.4, 17.25))).toFixed(1)}px,0)` });
  // round 10: the first photo opens from its centre and reaches the middle rule and the bottom edge at the same moment (it used to
  // rise to full height first and then wipe across); it settles from a slight zoom as it opens
  const ge = smoother(seg(u, 13.42, 13.95)), gk = ((1 - ge) * 100).toFixed(2);   // round 10b: it grows out of the bottom-right corner
  css(vwin, { clipPath: ge < 1 ? `inset(${gk}% 0 0 ${gk}%)` : 'none', visibility: ge > 0 ? 'visible' : 'hidden' });
  fadeUp(CU, u, 13.5, .3, .02, 0); fadeUp(VDM, u, 13.7, .3, .04, 16);
  if (!vL || vL.again) venueMeasure();
  // each venue holds, then the row slides one name along (eased, so the names settle in place)
  const n = VEN[vset].length, p = seg(u, 13.9, 16.4) * (n - 1), k = Math.min(n - 2, Math.floor(p)), f = smoother(Math.min(1, Math.max(0, (p - k - .2) / .6))), pe = k + f;
  const at = vL[k] + (vL[k + 1] - vL[k]) * f - (1 - out3(seg(u, 13.45, 14.0))) * 640;
  const ro = g > 0 ? '1' : '0';
  css(vrow, { opacity: ro }); css(vrowc, { opacity: ro });
  for (let i = 0; i < n; i++) {
    const x = VWX + vL[i] - at, tr = `translate3d(${x.toFixed(1)}px,0,0)`;
    css(VTD[i], { transform: tr }); css(VTI[i], { transform: tr });
    // the photo wipes in under its name's left edge, over the one before; once the next one covers it, it is hidden
    const cut = i ? Math.min(VWW, Math.max(0, x - VWX)) : 0, nx = i < n - 1 ? VWX + vL[i + 1] - at : 1e9;   // the first photo is opened by the centre reveal, not by its name
    css(VFI[i], { clipPath: `inset(0 0 0 ${cut.toFixed(1)}px)`, visibility: (cut < VWW && nx > VWX) ? 'visible' : 'hidden' });
    const zs = i ? 1 + .1 * cut / VWW : 1.12 - .12 * ge;   // (origin below: the first settles toward the corner it opens from)   // each photo settles from a light zoom as it wipes in
    css(SI[i], { transform: `translate3d(${(-40 + cut * .16).toFixed(1)}px,0,0) scale(${zs.toFixed(4)})`, transformOrigin: i ? '30% 50%' : '100% 100%' });
  }
  const cur = Math.round(pe);
  if (cur !== vcur) {
    const first = vcur < 0; vcur = cur;
    const txt = [VBLURB[vset][cur], VEN[vset][cur][0], `${String(cur + 1).padStart(2, '0')}&nbsp;&nbsp;|&nbsp;&nbsp;${String(n).padStart(2, '0')}`, VEN[vset][cur][1], VEN[vset][cur][4].split(' · ')[0] + ' ft', 'Up to ' + VEN[vset][cur][4].split(' · ')[1]];
    VD.forEach((el, i) => { el.innerHTML = txt[i]; if (!first) gsap.fromTo(el, { yPercent: 110 }, { yPercent: 0, duration: .55, ease: 'power3.out', delay: i * .04, overwrite: true }); });
  }
}

/* ======================================================================================================
   06 IN THEIR WORDS (2026-12-12, after the Lenval about section): night mist rises over the venues; a centre hairline, a tall photo
   on the left, the words on the right with the label sitting in the first line's indent, and the event beneath in two columns
   ====================================================================================================== */
const QUOTES = [
  { lines: ['They saw my vision and', 'stopped at nothing to make sure it', 'was executed to perfection. The tent', 'went up on Thursday, the lawn was', 'clean by Monday, and nobody gave', 'the weather a second thought.'],
    who: 'Maya R. — a wedding for 180 guests under a sailcloth 55 × 95 ft, with a dance floor and a long bar.', at: 'Harbour Lawn · June 2026', img: ['interior', '42% 50%'] },
  { lines: ['It rained all week and', 'not one guest noticed. The tent felt', 'like a house by the river, warm and', 'lit, and the sides came up the', 'moment the sun came back.'],
    who: 'James and Ola — 140 guests on their own lawn, sailcloth 44 × 82 ft with a lounge and a stage.', at: 'Millpond Meadow · May 2026', img: ['close', '38% 50%'] },
  { lines: ['Two hundred people, one', 'lawn, and a crew that was gone', 'before breakfast. Three summers', 'of client dinners now, and we have', 'never once had to chase them.'],
    who: 'Harbour & Co. — 220 guests in a clear-span 66 × 111 ft, set for dinner and talks.', at: 'Quay House · Sept 2026', img: ['corporate', '66% 50%'] },
];
scene('quote', 16.35, 20.25, IN(`
  <div class="full ext sbg" style="background:${NIGHT}"></div><div class="full ext sbg grain2" data-o=".07"></div>
  ${FOG('night')}
  <div class="ab" id="qline" style="left:720px;top:112px;width:1px;height:704px;background:rgba(255,255,255,.12);transform-origin:50% 0"></div>
  <div class="ab" id="qpf" style="left:16px;top:112px;width:448px;height:704px;overflow:hidden;border-radius:2.08px">
    ${QUOTES.map((q, i) => `<div class="ab qim" style="left:0;top:0;width:448px;height:704px;overflow:hidden;clip-path:inset(${i ? 100 : 0}% 0 0 0)">${IM(PH2(q.img[0]), 0, 0, 448, 704, q.img[1], 'transform-origin:50% 60%')}</div>`).join('')}
  </div>
  <div class="mk" style="left:488px;top:796px;height:20px"><div class="ln l12 qu2" style="color:rgba(255,255,255,.5)"><span class="qt" id="qat">${QUOTES[0].at}</span></div></div>
  ${[0, 1, 2, 3, 4, 5].map((k) => LN('qp ql', k ? 752 : 968, 103 + k * 40, `<span class="qt">${QUOTES[0].lines[k] || ''}</span>`, 40)).join('')}
  ${T('b14 wt qu', 976, 604, `<span id="qwho">${QUOTES[0].who}</span>`, 'width:320px')}
  <a class="l12 wt ul qu" href="#planner" style="left:976px;top:684px">Plan one like it</a>
  <div class="ab qu row" style="left:752px;top:777px;align-items:center"><button class="qa" data-q="-1" aria-label="Previous">${LU('left', 18)}</button><button class="qa" data-q="1" aria-label="Next">${LU('right', 18)}</button><span class="l12 wt" id="qn" style="margin-left:10px;opacity:.6">01/03</span></div>
`), 'sc msc tp');
const QL = $$('#s-quote .ln.ql'), QU = $$('#s-quote .qu'), QU2 = $$('#s-quote .ln.qu2'), qline = E('qline'), qpf = E('qpf'), QIM = $$('#s-quote .qim'), QTX = $$('#s-quote .qp .qt');
let qi = 0, qz = 1;
function quoteSet(i) {
  const q = QUOTES[i], lines = (el, t, k) => gsap.to(el, { yPercent: -110, duration: .32, ease: 'power2.in', delay: k * .03, overwrite: true, onComplete() { el.textContent = t; gsap.fromTo(el, { yPercent: 110 }, { yPercent: 0, duration: .7, ease: 'power3.out' }); } });
  QTX.forEach((el, k) => lines(el, q.lines[k] || '', k)); lines(E('qat'), q.at, 0);
  gsap.to(E('qwho'), { opacity: 0, duration: .25, onComplete() { E('qwho').textContent = q.who; gsap.to(E('qwho'), { opacity: 1, duration: .5 }); } });
  E('qn').textContent = `0${i + 1}/0${QUOTES.length}`;
  // the next photo opens upward over the last one, like a curtain, settling from a slight zoom
  const w = QIM[i]; w.style.zIndex = ++qz;
  gsap.fromTo(w, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.05, ease: 'power3.inOut' });
  gsap.fromTo(w.firstElementChild, { scale: 1.14 }, { scale: 1, duration: 1.5, ease: 'power3.out' });
}
function quoteUpdate(u) {
  slideFold(SC.quote.el, u, 16.4, 17.25, -50 * ease(seg(u, 19.4, 20.2)));   // slides up over the venues; settles back under the enquiry's mist
  css(qline, { transform: `scaleY(${out3(seg(u, 17.0, 17.7)).toFixed(3)})` });
  const pc = out3(seg(u, 17.0, 17.65));
  css(qpf, { clipPath: `inset(${((1 - pc) * 100).toFixed(2)}% 0 0 0 round 2.08px)` });
  rise(QL, u, 17.08, .34, .045); rise(QU2, u, 17.4, .3); fadeUp(QU, u, 17.35, .32, .05, 14);
}

/* ======================================================================================================
   07 START BUILDING YOUR MOMENT: clouds lit from below part like curtains onto the tent at night; the enquiry is a sentence you
   finish, half of it filled in from your plan
   ====================================================================================================== */
scene('form', 19.4, 22.65, `
  <div class="full sbg" style="background:${NIGHT}"></div>
  <img class="full sbg" id="nbg" src="${PH('night')}" alt="" style="object-fit:cover;object-position:50% 60%">
  <div class="full sbg" id="novl" style="background:linear-gradient(180deg,rgba(10,13,20,.8) 0%,rgba(44,36,26,.72) 55%,rgba(10,13,20,.88) 100%)"></div>
  <img class="full" id="dbg" src="img/ph/day.jpg?v=1" alt="" style="object-fit:cover;object-position:50% 60%;opacity:0">
  ${FOG('night')}
  ${LN('d68 wt fm1', 0, 132, 'Start building', 75, 'width:1440px;text-align:center')}${LN('d68 wt fm1', 0, 206.8, 'your moment', 75, 'width:1440px;text-align:center')}
  <form class="ab" id="enq" style="left:0;top:404px;width:1440px;height:380px" novalidate>
    <div class="frw t24 wt fmu" style="left:0;top:0;width:1440px"><span>My name is</span><input class="fi" name="name" placeholder="Your name" autocomplete="name" aria-label="Your name" style="width:188px"><span>and we are planning a</span><span class="sel"><i class="chev">${LU('down', 18)}</i><select class="fi fill" name="occasion" aria-label="Occasion" style="width:170px"><option>Wedding</option><option>Party</option><option>Corporate</option><option>Festival</option><option>Dinner</option></select></span></div>
    <div class="frw t24 wt fmu" style="left:0;top:58px;width:1440px"><span>for</span><input class="fi fill" name="guests" inputmode="numeric" aria-label="Guests" style="width:76px"><span>guests on</span><input class="fi fill" name="date" value="Sat 14 June 2027" aria-label="Date" style="width:226px"><span>at</span><span class="sel"><i class="chev">${LU('down', 18)}</i><select class="fi fill" name="venue" aria-label="Venue" style="width:224px"><option>Our own lawn</option><option>A Cumulo venue</option><option>Not sure yet</option></select></span></div>
    <div class="frw t24 wt fmu" style="left:0;top:116px;width:1440px"><span>Our plan is a</span><input class="fi fill" name="tent" readonly aria-label="Tent" style="width:256px"><span id="fext">with a dance floor and bar.</span></div>
    <div class="frw t24 wt fmu" style="left:0;top:174px;width:1440px"><span>Reach me at</span><input class="fi" name="contact" placeholder="Email or phone" autocomplete="email" aria-label="Email or phone" style="width:256px"></div>
    ${T('l12 wt fmu', 0, 252, 'Guests, tent and venue come from your plan · change anything', 'width:1440px;text-align:center;opacity:.55', 'id="fnote"')}
    <div class="ab fmu" style="left:0;top:300px;width:1440px;display:flex;justify-content:center;gap:16px;align-items:center">${PEAK('Send enquiry', { cls: 'wh', at: 'data-act="send"' })}<span class="l12 wt" style="opacity:.6;padding-top:10px">Reply within one working day</span></div>
  </form>
  <div class="ab" id="thanks" style="left:0;top:420px;width:1440px;opacity:0;visibility:hidden">
    <div class="t32 wt" style="width:1440px;text-align:center" id="thx"></div>
    ${T('l12 wt', 0, 60, 'A planner will reply within one working day', 'width:1440px;text-align:center;opacity:.6')}
  </div>
`);
const FM1 = $$('#s-form .ln.fm1'), FMU = $$('#s-form .fmu'), nbg = E('nbg'), enq = E('enq');
const MCX = document.createElement('canvas').getContext('2d');
const textW = (s) => { MCX.font = '300 24px Poppins'; return MCX.measureText(s.toUpperCase()).width + s.length * .48; };
function formSync() {
  const t = sizeTent(PL.g, PL.style, PL.ex), f = enq.elements;
  f.guests.value = PL.g; f.tent.value = `Sailcloth ${t.w} × ${t.l} ft`; f.tent.style.width = Math.ceil(textW(f.tent.value) + 18) + 'px';
  const ex = { dance: 'a dance floor', bar: 'a bar', stage: 'a stage', lounge: 'a lounge' }, list = PL.ex.map((k) => ex[k]);
  E('fext').textContent = list.length ? `with ${list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list.at(-1) : list[0]}.` : 'as drawn.';
}
/* round 8 (2026-12-13): the enquiry stays put as you scroll on. Every line drifts upward and dissolves, top line first; the same
   tent turns from night to a clear morning (img/ph/day.jpg, the night photo relit by ChatGPT, same framing); then a fog bank rises
   from the bottom and brings the footer with it */
const dbg = E('dbg'), novl = E('novl'), FMK = FM1.map((el) => el.parentNode), THX = [...E('thanks').children];
const FLINE = 600;   // where the footer's fog bank settles: the wordmark sits on its solid body, the tent stands above it
const bankK = (u) => seg(u, 21.25, 22.35), bankLine = (u) => { const e = 1 - (1 - bankK(u)) ** 2.2; return lerp(VY + VH + .55 * VW * .625, FLINE, e); };
const FOUT0 = 20.95, FOUTS = .035, FOUTD = .34;
const dissolve = (j, u) => smoother(seg(u, FOUT0 + j * FOUTS, FOUT0 + j * FOUTS + FOUTD));
function formUpdate(u) {
  fogFold(SC.form.el, u, 19.4, 20.2);   // night mist rises over the testimonials, then the lit tent comes up through it
  // the photo drifts up as the bank rises so more of the tent stands above it, but its bottom edge always stays under the solid fog
  // round 10: a sunrise you can follow instead of a crossfade. The night lifts, a warm dawn glow rises off the horizon on the left,
  // then daylight spreads out from the sun (upper left) across the frame and the glow burns off
  // round 10b: no visible shape: the whole frame lightens evenly. First the night lifts (the shade thins, the photo brightens a
  // little), then the morning comes through across the whole frame at once, slowly
  const dawn = smoother(seg(u, 20.98, 21.5)), day = smoother(seg(u, 21.2, 21.95)), lift = Math.max(-160 * smoother(seg(u, 21.3, 22.35)), Math.min(0, bankLine(u) - (VY + VH) + 30));
  const bt = `translate3d(0,${lift.toFixed(1)}px,0) scale(${(1.12 - .12 * ease(seg(u, 19.6, 20.4))).toFixed(4)})`;
  css(nbg, { transform: bt, filter: dawn > 0 ? `saturate(.8) brightness(${(1 + .35 * dawn).toFixed(3)})` : 'saturate(.8)' }); if (u > 20.2) css(novl, { opacity: (1 - .6 * dawn).toFixed(3) }); css(dbg, { transform: bt, opacity: day.toFixed(3), visibility: day > 0 ? 'visible' : 'hidden' });
  rise(FM1, u, 19.95, .34, .06);
  FMK.forEach((el, j) => { const o = dissolve(j, u); css(el, { opacity: (1 - o).toFixed(3), transform: `translate3d(0,${(-80 * o).toFixed(1)}px,0)`, filter: o > 0 ? `blur(${(8 * o).toFixed(2)}px)` : 'none' }); });
  FMU.forEach((el, i) => {
    const a = 20.1 + i * .05, e = out3(seg(u, a, a + .32)), o = dissolve(FMK.length + i, u), v = e * (1 - o);
    css(el, { opacity: v.toFixed(3), transform: `translate3d(0,${((1 - e) * 18 - 80 * o).toFixed(1)}px,0)`, filter: o > 0 ? `blur(${(8 * o).toFixed(2)}px)` : 'none', visibility: v > .01 ? 'visible' : 'hidden' });
  });
  THX.forEach((el, i) => { const o = dissolve(FMK.length + 2 + i, u); css(el, { transform: `translate3d(0,${(-80 * o).toFixed(1)}px,0)`, filter: o > 0 ? `blur(${(8 * o).toFixed(2)}px)` : 'none', opacity: (1 - o).toFixed(3) }); });
}

/* ======================================================================================================
   08 BACK ABOVE THE CLOUDS: dawn after the party; the wordmark sinks into the cloud sea; the footer on the mist
   ====================================================================================================== */
scene('foot', 21.2, TOTAL + .01, IN(`
  <div class="ab" id="fbank" style="left:var(--vx);top:0;width:var(--vw);height:0">${['back', 'front'].map((b) => `<div class="fgl fb"><img src="img/fog/white-${b}.webp?v=3" alt=""><i style="background:#F7F7F6"></i></div>`).join('')}</div>
  <div class="ab" id="fcont" style="left:0;top:0;width:1440px;height:900px">
    <div class="ab" id="wm" style="left:0;top:598px;width:1440px;text-align:center;font:200 132px/1 Poppins;letter-spacing:4px;color:${NAVY};white-space:nowrap">CUMULO</div>
    ${T('l12 fo', 16, 770, 'Explore', 'color:rgba(0,0,0,.5)')}<div class="ab fo" style="left:16px;top:794px;display:grid;grid-template-columns:96px 96px"><a class="b14s ul" href="#occasions">Tents</a><a class="b14s ul" href="#venues">Venues</a><a class="b14s ul" href="#planner">Planner</a><a class="b14s ul" href="#words">Journal</a></div>
    ${T('l12 fo', 476, 770, 'Visit', 'color:rgba(0,0,0,.5)')}${T('b14s fo', 476, 794, 'Harbour Barn, Quay Road<br>Saltgrass Bay')}
    ${T('l12 fo', 800, 770, 'Talk to a planner', 'color:rgba(0,0,0,.5)')}<div class="ab fo" style="left:800px;top:794px;display:flex;flex-direction:column"><a class="b14s ul" href="tel:+14015550144">+1 (401) 555 0144</a><a class="b14s ul" href="mailto:hello@cumulo.events">hello@cumulo.events</a></div>
    <a class="l12 fo ul" href="#top" style="left:1180px;top:770px;width:244px;text-align:right">Back to the sky</a>${T('l12 fo', 1180, 846, '© 2026 Cumulo Tented Events', 'text-align:right;width:244px;color:rgba(0,0,0,.5)')}
  </div>
`), 'sc msc fl');
const FB = $$('#s-foot .fb'), fcont = E('fcont'), FCO = [...fcont.children];
function footUpdate(u) {
  // the bank's solid line rises from below the window and slows onto FLINE; the soft back band leads, the billowed front band trails
  // a little and meets it (the compact Stillform fold, stopped part way); both drift sideways like smoke
  const k = bankK(u), e = 1 - (1 - k) ** 2.2, hb = VW * .625, hf = VW * .382;
  const sb = bankLine(u), sf = sb + 70 * (1 - e);
  css(FB[0], { transform: `translate3d(${(16 * Math.sin(time * .19)).toFixed(1)}px,${(sb - .52 * hb).toFixed(1)}px,0)`, opacity: sm(0, .22, k).toFixed(3) });
  css(FB[1], { transform: `translate3d(${(-22 * Math.sin(time * .15 + 1.3)).toFixed(1)}px,${(sf - .82 * hf).toFixed(1)}px,0)`, opacity: sm(.03, .28, k).toFixed(3) });
  // the footer rides on the solid body, so it comes up with the cloud and settles with it
  css(fcont, { transform: `translate3d(0,${(sb - FLINE).toFixed(1)}px,0)` });
  FCO.forEach((el, i) => { const f = out3(seg(u, 21.75 + i * .02, 22.2 + i * .02)); css(el, { opacity: f.toFixed(3) }); });
}

/* ======================================================================================================
   the folds: veils at stage level, above both scenes they join, so their frosted blur covers the page that is leaving
   ====================================================================================================== */
fx.innerHTML = `
  <div class="fg" id="f2"></div>
  <div class="fg" id="asc">
    <div id="ascw" style="position:absolute;left:var(--vx);top:var(--vy);width:var(--vw);height:var(--vh)">
    <div id="ascbox" style="position:absolute;inset:0;overflow:hidden"><div id="ascq" style="position:absolute;left:0;top:0;overflow:hidden;transform-origin:50% 50%;will-change:transform;backface-visibility:hidden">
      <img id="ascimg" src="${PH2('top-close-sq')}" alt="" style="position:absolute;inset:0;width:100%;height:100%">
      <img id="ascib" src="${PH2('top-close-sq')}" alt="" style="position:absolute;inset:0;width:100%;height:100%;filter:blur(3.5px);transform:scale(1.02);opacity:0;will-change:opacity">
      <div id="ascd" style="position:absolute;inset:0;background:#10141a;opacity:0;will-change:opacity"></div>
    </div></div>
    <div id="ascp" style="position:absolute;inset:0;background:${PAPER};opacity:0"></div>
    <div id="amist" style="position:absolute;inset:0;overflow:hidden">${[['cap', 't'], ['capb', 'b'], ['side', 'l'], ['sider', 'r'], ['near', '']].map(([n, d]) => `<div class="ams" style="position:absolute;left:0;top:0;opacity:0;transform-origin:0 0;will-change:transform,opacity"><div class="amk" style="position:absolute;left:0;top:0;will-change:transform;${d ? `-webkit-mask-image:url(img/fog/edge-${d}.webp?v=1);mask-image:url(img/fog/edge-${d}.webp?v=1);-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat` : ''}"><img src="img/fog/mist-${n}.webp?v=2" alt="" style="position:absolute;left:0;top:0;will-change:transform"></div></div>`).join('')}</div>
    </div>
    <div class="ab" id="asct" style="left:0;top:0;width:1440px;height:900px">
      ${LN('d56 asl', 0, 360, 'The view', 62, 'width:1440px;text-align:center')}${LN('d56 asl', 0, 421.6, 'from above', 62, 'width:1440px;text-align:center')}
      ${LN('l12 asl', 0, 500, 'Every tent is planned from the sky first', 20, 'width:1440px;text-align:center;color:#909090')}
    </div>
  </div>
  <div class="fg" id="f4"></div><div class="fg" id="f5"></div><div class="fg" id="f6"></div><div class="fg" id="f7"></div>`;
const FG = { f2: [6.5, 7.3], asc: [9.4, 11.1], f4: [13.0, 13.92], f5: [16.4, 17.3], f6: [19.1, 20.36], f7: [21.7, 22.6] };
['t', 'b', 'l', 'r'].forEach((d) => { new Image().src = `img/fog/edge-${d}.webp?v=1`; });
const ascbox = E('ascbox'), ascimg = E('ascimg'), ascq = E('ascq'), ascib = E('ascib'), ascd = E('ascd'), ascw = E('ascw'), ascp = E('ascp'), ASL = $$('#asc .ln.asl'), asct = E('asct'), ascG = E('asc'), AMS = $$('#amist .ams');
const smoother = (k) => k * k * k * (k * (k * 6 - 15) + 10);   // zero speed and zero acceleration at both ends: no jolt as it opens
function ascUpdate(u) {
  // the card's rect at the moment it opens, in window space; the full-screen photo starts exactly as the card shows it
  const { at } = occPos(occV(ASC0)), [cx, cy] = at[OASC], e1 = smoother(seg(u, ASC0, 10.05));
  const sF = Math.max(VW, VH) / 1536, sC = OS / 1536, k0 = sC / sF;   // round 10k: no zoom-out once open: the photo only grows, then holds
  // round 10b: the card never changes shape as it opens. The photo is square (1536 x 1536) and the clip is always exactly that
  // square, so the picture only grows (geometric zoom, even to the eye) and glides to the centre; the window crops it once it is
  // larger than the window
  const sc = k0 * Math.pow(1.04 / k0, e1), tx = (cx + OS / 2 - (VX + VW / 2)) * (1 - e1), ty = (cy + OS / 2 - (VY + VH / 2)) * (1 - e1);
  // round 10d (the user saw it shake): the photo, its blurred twin and the shade live in one square box (the window's longer side,
  // centred) that only ever changes its transform, so the whole opening is one GPU layer moving: no clip-path or filter is redrawn
  // per frame, and the edge and the picture can never drift apart by a pixel
  const S0 = Math.max(VW, VH);
  css(ascq, { width: `${S0.toFixed(1)}px`, height: `${S0.toFixed(1)}px`, left: `${((VW - S0) / 2).toFixed(1)}px`, top: `${((VH - S0) / 2).toFixed(1)}px`, borderRadius: `${(2.08 / k0).toFixed(2)}px`,
    transform: `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${sc.toFixed(5)})` });
  // fog, not puffs (2026-12-13, round 6), after the user's drone photo of fog over a forest (tools/fog/mist.py). Round 6c: the fog
  // closes in from all four edges at once (top, bottom, left, right, each layer densest along its own edge) until the whole window
  // is soft cloud and the ground is gone; the title reveals on it; then the cloud spreads back out to every side and the planner
  // comes up from the middle.
  const fin = (a, b) => smoother(seg(u, a, b)), I = [fin(9.95, 10.44), fin(9.98, 10.47), fin(9.96, 10.45), fin(9.97, 10.46), fin(10.18, 10.48)];   // even, so the closing reads
  const ground = sm(10.3, 10.48, u), spread = smoother(seg(u, 10.68, 11.08)), rv = smoother(seg(u, 10.76, 11.08));
  css(ascbox, { visibility: ground < 1 ? 'visible' : 'hidden' });
  css(ascib, { opacity: I[0].toFixed(3) }); css(ascd, { opacity: (.26 * I[0]).toFixed(3) });   // softened and dimmed under the fog by opacity alone
  // the paper under the cloud opens from the middle exactly where the planner fades in (the inverse of its mask), paper onto paper
  const R = 1300 * rv, pm = rv > 0 ? `radial-gradient(circle at ${(720 - VX).toFixed(0)}px ${(450 - VY).toFixed(0)}px, transparent ${R.toFixed(0)}px, #000 ${(R + 420).toFixed(0)}px)` : 'none';
  css(ascp, { opacity: ground.toFixed(3), maskImage: pm, webkitMaskImage: pm });
  // each layer is larger than the window (cover, then 1.12x) so its drift never shows an edge
  const w = 1.12 * Math.max(VW, VH * 1.6), h = w / 1.6, X0 = (VW - w) / 2, Y0 = (VH - h) / 2;   // window space (#amist sits on the window)
  // the edge each comes from (unit x, y), drift amplitude, drift period (s), the way its front rolls in
  const D = [[0, -1, .016, 47, 't'], [0, 1, .016, 41, 'b'], [-1, 0, .02, 37, 'l'], [1, 0, .02, 43, 'r'], [0, 0, .03, 23, '']];
  // round 10d: the fronts move without repainting. Each layer is three nested boxes: the layer (drift and spread), the cloud-edge
  // mask (2x the layer's length, slid along its axis) and the fog photo (slid back the other way, so it stays put). Only
  // transforms and opacity change per frame
  AMS.forEach((el, i) => {
    const e = I[i], [sx, sy, amp, per, dir] = D[i];
    if (e <= 0 || spread >= 1) { css(el, { opacity: '0', visibility: 'hidden' }); return; }
    const out = .03 * (1 - e) + .12 * spread, wob = Math.sin(time * 2 * Math.PI / per + i * 1.7);
    const x = X0 + (sx * out + amp * wob) * VW, y = Y0 + (sy * out + amp * .4 * Math.cos(time * 2 * Math.PI / per + i)) * VH;
    // f: where the front stands as a fraction of the layer from its own edge; it rolls in, and back out as the cloud spreads
    const f = spread > 0 ? 1.35 - 1.05 * spread : -.25 + 1.6 * e;
    const k = el._k ||= { m: el.firstElementChild, im: el.firstElementChild.firstElementChild };
    // round 10e (the user's recording showed the fog blinking out and coming back in blocks: Chrome was drawing these big layers
    // late, tile by tile): each layer is laid out at half size and scaled up 2x, a quarter of the pixels. Fog is soft, so it
    // looks the same
    const hw = w / 2, hh = h / 2, sp = 1 + .14 * spread;
    let mx = 0, my = 0, mw = hw, mh = hh;
    if (dir === 't' || dir === 'b') { mh = 2 * hh; my = (dir === 't' ? f - 1.4 : .4 - f) * hh; }
    else if (dir) { mw = 2 * hw; mx = (dir === 'l' ? f - 1.4 : .4 - f) * hw; }
    css(el, { width: `${hw.toFixed(0)}px`, height: `${hh.toFixed(0)}px`, visibility: 'visible', opacity: (sm(0, .12, e) * (i === 4 ? .9 : 1) * (1 - sm(.75, 1, spread))).toFixed(3),
      transform: `translate3d(${(x + w / 2 * (1 - sp)).toFixed(2)}px,${(y + h / 2 * (1 - sp)).toFixed(2)}px,0) scale(${(2 * sp).toFixed(5)})` });
    css(k.m, { width: `${mw.toFixed(0)}px`, height: `${mh.toFixed(0)}px`, transform: `translate3d(${mx.toFixed(2)}px,${my.toFixed(2)}px,0)` });
    css(k.im, { width: `${hw.toFixed(0)}px`, height: `${hh.toFixed(0)}px`, transform: `translate3d(${(-mx).toFixed(2)}px,${(-my).toFixed(2)}px,0)` });
  });
  rise(ASL, u, 10.48, .16, .035); css(asct, { opacity: (1 - sm(10.68, 10.76, u)).toFixed(3), transform: `translate3d(0,${(-36 * sm(10.67, 10.8, u)).toFixed(1)}px,0)` });   // the title reveals once the cloud has closed
}

/* ======================================================================================================
   nav, scroll and input
   ====================================================================================================== */
function theme(u) {
  const dark = u < 3.58 || (u > 6.95 && u < 10.16) || (u > 17.2 && u < 21.62);
  nav.classList.toggle('lt', dark); navBtn.classList.toggle('wh', (u > 6.95 && u < 10.16) || (u > 17.2 && u < 21.62));
  css(nav, { opacity: ready ? out3(clamp(introT * 2.4 - .2)).toFixed(3) : '0' });
}
const lenis = new Lenis({ lerp: .09, wheelMultiplier: .9 });
lenis.stop();
let U = 0, su = 0, ready = false, introT = 0, UV = 0, lastU = 0;
const goTo = (h) => { if (GO[h] == null) return; const d = Math.abs(GO[h] - U); lenis.scrollTo(GO[h] * H, { duration: Math.min(3.6, 1.2 + d * .12), force: true }); };
const PT = { nx: 0, ny: 0, sx: 0, sy: 0 };
addEventListener('pointermove', (e) => { PT.nx = e.clientX / innerWidth * 2 - 1; PT.ny = e.clientY / innerHeight * 2 - 1; });
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act],[data-cg],[data-cu],[data-step],[data-style],[data-ex],[data-unit],[data-set],[data-q],a[href^="#"]'); if (!t) return;
  const d = t.dataset;
  if (d.act === 'send') { e.preventDefault(); send(); return; }
  if (t.tagName === 'A') { e.preventDefault(); if (t.getAttribute('href') === '#planner' && t.closest('#calc')) renderPlan(); goTo(t.getAttribute('href')); return; }
  e.preventDefault();
  if (d.cg) { PL.g = clamp(PL.g + +d.cg, 20, 400); renderPlan(true); }
  if (d.cu) { PL.unit = d.cu; renderPlan(true); }
  if (d.step) { PL.g = clamp(PL.g + +d.step, 20, 400); renderPlan(true); }
  if (d.style) { PL.style = d.style; renderPlan(true); }
  if (d.ex) { const k = d.ex; PL.ex = PL.ex.includes(k) ? PL.ex.filter((x) => x !== k) : [...PL.ex, k]; renderPlan(true); }
  if (d.unit) { PL.unit = d.unit; renderPlan(true); }
  if (d.set && d.set !== vset) setVenues(d.set, true);
  if (d.q) { qi = (qi + +d.q + QUOTES.length) % QUOTES.length; quoteSet(qi); }
});
enq.addEventListener('input', (e) => { const f = e.target; if (f.classList.contains('fi')) { f.classList.toggle('fill', !!f.value.trim()); f.classList.remove('err'); } if (f.name === 'guests') { const g = parseInt(f.value); if (g >= 20 && g <= 400) { PL.g = g; renderPlan(); } } });
enq.addEventListener('submit', (e) => { e.preventDefault(); send(); });
function send() {
  const f = enq.elements, miss = ['name', 'contact'].filter((k) => !f[k].value.trim());
  miss.forEach((k) => f[k].classList.add('err'));
  if (miss.length) { E('fnote').textContent = 'Your name and a way to reach you, and we will do the rest'; f[miss[0]].focus({ preventScroll: true }); return; }
  E('thx').textContent = `Thank you, ${f.name.value.trim().split(' ')[0]}. Your ${f.occasion.value.toLowerCase()} is with a planner.`;
  gsap.to(enq, { autoAlpha: 0, y: -20, duration: .45, ease: 'power2.in' }); gsap.fromTo(E('thanks'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .7, delay: .35, ease: 'power3.out' });
}

/* ---------- fit ---------- */
function fit() {
  W = root.clientWidth || innerWidth; H = innerHeight; S = Math.min(W / 1440, H / 900); DPR = Math.min(devicePixelRatio || 1, 2);
  VW = W / S; VH = H / S; VX = (1440 - VW) / 2; VY = (900 - VH) / 2;
  const st = root.style; st.setProperty('--s', S); st.setProperty('--vx', VX + 'px'); st.setProperty('--vy', VY + 'px'); st.setProperty('--vw', VW + 'px'); st.setProperty('--vh', VH + 'px');
  E('spacer').style.height = (TOTAL + 1) * H + 'px';
  if (HERO) HERO.size(VX, VY, VW, VH, Math.min(1.5, S * DPR));
}
addEventListener('resize', () => { fit(); lenis.resize(); });

/* ---------- frame ---------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
  lenis.raf(now);
  if (!ready) return;
  if (introT < 1) introT = Math.min(1, introT + dt / 2.4);
  const target = lenis.scroll / H; su += (target - su) * (1 - Math.exp(-dt * 10)); if (Math.abs(target - su) < 1e-4) su = target;
  const u = U = clamp(su, 0, TOTAL);
  if (dt > 0) { UV += ((u - lastU) / dt - UV) * (1 - Math.exp(-dt * 6)); lastU = u; }
  PT.sx += (PT.nx - PT.sx) * (1 - Math.exp(-dt * 2.5)); PT.sy += (PT.ny - PT.sy) * (1 - Math.exp(-dt * 2.5));
  for (const k in SC) { const s = SC[k], on = u >= s.from && u <= s.to; if (on !== s.on) { s.on = on; s.el.classList.toggle('on', on); } }
  for (const k in FG) { const on = u >= FG[k][0] && u <= FG[k][1], g = E(k); if (on !== g.classList.contains('on')) g.classList.toggle('on', on); }
  if (SC.hero.on) heroUpdate(u);
  if (SC.found.on) foundUpdate(u);
  if (SC.occ.on || E('f2').classList.contains('on')) occUpdate(u);
  if (ascG.classList.contains('on')) ascUpdate(u);
  if (SC.plan.on) planUpdate(u);
  if (SC.coast.on) coastUpdate(u);
  if (SC.quote.on) quoteUpdate(u);
  if (SC.form.on || E('f6').classList.contains('on')) formUpdate(u);
  if (SC.foot.on) footUpdate(u);
  theme(u);
}
requestAnimationFrame(frame);

/* ---------- load ---------- */
const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(i); i.src = src; });
(async () => {
  const ln = E('loadN'); let n = 0;
  const HS = { hg: PH('top-high-m'),   // round 10: the meadow tent is now four small white peak tents (ChatGPT, tools/tent/hg2-*)
     ma: `img/ph/top-event-l.webp?v=${IV}`,   // round 9: both tents lit from inside; the meadow tent dressed with tables, lights and guests (ChatGPT edits, pasted into the originals)
    vh: CLS('vh'), ve0: CLS('ve0'), ve3: CLS('ve3') };
  for (const n of CLOUD_SPRITES) HS[n] = `img/cl/${n}.webp?v=${IV}`;
  const stageImgs = $$('#stage img').filter((i) => i.getAttribute('src'));
  const total = Object.keys(HS).length + stageImgs.length, tick = () => { ln.textContent = 'Raising the canvas · ' + String(Math.round(++n / total * 100)).padStart(3, '0'); };
  await Promise.all([...Object.entries(HS).map(([k, s]) => loadImg(s).then((i) => { HIMG[k] = i; tick(); })), ...stageImgs.map((i) => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(tick))]);
  await Promise.all(['200 68px Poppins', '300 32px Poppins', '400 12px Poppins', '500 14px Poppins'].map((f) => document.fonts.load(f))); await document.fonts.ready;
  HERO = createHero(hcv, HIMG);
  setVenues('coast'); renderPlan(false);
  fit();
  const u0 = parseFloat(Q.get('u'));
  if (!isNaN(u0)) { lenis.scrollTo(u0 * H, { immediate: true, force: true }); su = u0; introT = 1; }
  ready = true;
  gsap.to('#load', { autoAlpha: 0, duration: isNaN(u0) ? .8 : .01, delay: isNaN(u0) ? .2 : 0, ease: 'power2.inOut', onComplete() { lenis.start(); } });
  window.__go = (u) => { lenis.scrollTo(u * H, { immediate: true, force: true }); su = u; };
  window.__dbg = { PL, SC, get u() { return U; }, renderPlan }; window.__ready = true;
})();
fit();

/* round 9 (2026-12-13): the stage and its scenes are pointer-events:none (so fog bands, veils and shades never catch the pointer),
   which left only buttons and links hittable: the browser pane's element picker fell through to <body>. Mark the real content of
   every scene (text, photos, drawings, the cards) as hittable; decorative layers stay see-through */
const NOHIT = '.fogf, .fgl, #fbank, .vl, .sbg, .gr, .sh, .bg, .ln1, #htop, #hshade';
function markOne(el) {
  if (el.nodeType !== 1 || el.classList.contains('pk') || el.closest(NOHIT)) return;
  const tag = el.tagName.toLowerCase();
  if (tag === 'img' || tag === 'canvas' || (tag === 'svg' && !el.parentElement.closest('svg')) || el.classList.contains('gA') || el.id === 'pbox'
    || /url\(/.test(el.style.backgroundImage) || [...el.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim())) el.classList.add('pk');
}
const markHits = (n) => { if (n.nodeType === 1) [n, ...n.querySelectorAll('*')].forEach(markOne); };
markHits(stage);
// text that arrives later (a venue's story, the planner's size) lands as a bare text node: mark the element it lands in
new MutationObserver((ms) => ms.forEach((m) => { m.addedNodes.forEach(markHits); if (m.target !== stage) markOne(m.target); })).observe(stage, { childList: true, subtree: true });
