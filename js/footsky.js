/* 08 Back to the sky: the footer, drawn live with WebGL2 (2026-12-13).
   The camera is high above the valley again: the land and its two tents in the upper part, a deck of cloud below that thickens into
   clean white where the footer's words sit. The v2 stills looked pasted on (cut-out puffs, no shadow, no haze, grey smudges where
   sprites overlapped, saturated land up to the edge). Here:
   - the deck is ONE volumetric render (tools/foot/deck.py, Blender Cycles): lit by the valley photo's own low sun from the right,
     so it has warm lit tops, cool shaded flanks, self-shadow and light through its thin edges, with cells, tongues and wisps at its
     edge and a calm floor deeper in (img/foot/deck.webp);
   - the same render gives the deck's shadow on the land, offset away from the sun as in the photo's tree shadows (img/foot/shade.webp);
   - the land hazes toward the deck: it greys, lifts and softens where the cloud is near, so it is never saturated up to the edge;
   - the deck melts into paper white toward the bottom.
   Motion: the deck drifts with the wind and its edges smoke (a slow flow field warps it, more where it is thin; it re-forms, never
   loops visibly); scrolling stirs it. Arrival (p 0 -> 1): the deck rises from below the frame and condenses, the land falls away.
   Grain is not drawn here (the page's static grain sits on top). */
import { clamp, ease } from './util.js?v=1';

const LAND = { w: 4608, h: 2592, tent: [2520, 1350] };       // the valley photo; the clearing tent's centre in its px
const SET = { x: 760, y: 236, s: .62 };                      // settled: the tent's stage point, the photo's scale (2026-12-13: nearer, so only the clearing tent shows)
const DECK = { x0: -220, y0: -30, w: 1880, h: 900 };   // 2026-12-13: higher again, so the billows meet the white instead of sinking under it   // 50 px higher than the test page (2026-12-13): the wordmark lies on the white          // the deck render's frame in stage px
const ARR = { land: 1.08, lift: 240, deck: 1.04 };            // arrival: land nearer, deck lower and a touch nearer
export const FOOT_IMAGES = { land: 'img/ph/top-high-h.jpg', deck: 'img/foot/deck.webp', shade: 'img/foot/shade.webp' };

const VS = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP * 2. - 1., 0., 1.); }`;

const FS = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D uL, uD, uS;
uniform vec2 uRes; uniform float uK, uVX, uVY, uLS, uZ, uAmp, uLift, uDS, uForm; uniform vec4 uLT; uniform vec2 uSway;
float h(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
vec2 flow(vec2 p, float z){                                          // a smooth swirl, two octaves, slowly re-forming
  vec2 a = vec2(vn(vec3(p, z)), vn(vec3(p + 17.3, z))) - .5;
  vec2 b = vec2(vn(vec3(p * 2.3 + 4.1, z * 1.7)), vn(vec3(p * 2.3 + 9.7, z * 1.7))) - .5;
  return a + b * .45;
}
const vec2 DXY = vec2(${DECK.x0}., ${DECK.y0}.), DWH = vec2(${DECK.w}., ${DECK.h}.);
vec4 deckAt(vec2 st, float lod){                                     // premultiplied deck at a stage point (white below the render)
  vec2 du = (st - DXY) / DWH;
  if (du.y > 1.) return vec4(.968, .966, .962, 1.);
  if (du.y < 0. || du.x < 0. || du.x > 1.) return vec4(0.);
  return textureLod(uD, du, lod);
}
void main(){
  vec2 fc = gl_FragCoord.xy, st = vec2(uVX + fc.x / uK, uVY + (uRes.y - fc.y) / uK);
  // the deck's own frame: risen by uLift, scaled by uDS about the frame's centre, swayed by the wind
  vec2 ds = (st - vec2(720., 450.)) / uDS + vec2(720., 450.) - vec2(0., uLift) - uSway;
  // the deck climbs the two sides of the window (2026-12-13): cloud frames the valley on every side, not only below
  float vw = uRes.x / uK, vh = uRes.y / uK, sx = abs(st.x - (uVX + vw * .5)) / (vw * .5), side = smoothstep(.22, 1.1, sx);   // a wide, gentle ramp: a steep one shears the billows into streaks
  float climb = 210. * side * (.85 + .3 * vn(vec3(st.x / 420., 1.7, uZ * .3)));   // varies along x only: no vertical smear
  vec2 ds0 = ds; ds.y += climb;
  // smoke: a slow flow warps the deck, gently in its body and more where it is thin (sampled from a blurred alpha)
  float thin = 1. - smoothstep(.25, .95, deckAt(ds, 3.).a);
  vec2 fw = flow(ds / 170., uZ) * uAmp * (.35 + .65 * thin) + flow(ds / 60. + 3., uZ * 1.6) * uAmp * .35 * thin;
  vec2 dp = ds + fw;
  vec4 D = deckAt(dp, 0.);
  // forming: on arrival the thin cloud is not there yet; it condenses as the deck settles
  float a0 = D.a, a1 = clamp((a0 - uForm) / (1. - uForm), 0., 1.); a1 = mix(a1, a1 * a1 * (3. - 2. * a1), uForm * 1.8);
  D *= a0 > 0. ? a1 / a0 : 0.;
  // the land: the valley photo, nearer on arrival
  vec2 luv = ((st - uLT.xy) / uLS + uLT.zw) / vec2(${LAND.w}., ${LAND.h}.);
  float nr = deckAt(ds, 4.5).a, nr2 = deckAt(ds + vec2(0., 40.), 6.5).a;     // how near the deck is, wide and wider
  float hz = smoothstep(.0, .7, nr), hz2 = smoothstep(.0, .55, nr2);
  vec3 land = textureLod(uL, luv, log2(max(1., 1. / (uLS * uK))) + .7 * hz2).rgb;
  // (past the photo's edge, never streaks: the land goes to haze there; the deck covers it anyway)
  vec2 lo = max(vec2(0.), max(-luv, luv - 1.)) * vec2(${LAND.w}., ${LAND.h}.) * uLS;
  land = mix(land, vec3(.82, .85, .89), smoothstep(0., 60., max(lo.x, lo.y)));
  // the deck's shadow on the land (rendered with the deck, so it falls away from the sun like the photo's tree shadows)
  vec2 su = (dp - DXY) / DWH;
  float sh = (su.y > 1.) ? 0. : texture(uS, su).r;
  land *= mix(1., .34 + .66 * sh, 1. - uForm * 1.4);
  // aerial haze: near the deck the land loses its colour and lifts toward a pale blue-grey; a little everywhere (we are high)
  float lum = dot(land, vec3(.299, .587, .114));
  land = mix(land, vec3(lum), .34 * hz2 + .08);
  land = mix(land, vec3(.80, .84, .89), .36 * hz2 + .16 * hz + .05);
  // the deck over the land, then the paper white it melts into toward the bottom
  vec3 col = land * (1. - D.a) + D.rgb;
  // light wisps hang in from the top corners: the deck's own thin edge, turned over (kept faint, the nav sits on them)
  vec2 dt = vec2(ds0.x * .92 + 380., 520. - (st.y - uVY) * 1.15);
  vec4 Dt = deckAt(dt + fw * .6, 0.) * (.18 + .3 * side) * (1. - smoothstep(.0, .42, (st.y - uVY) / vh));
  col = col * (1. - Dt.a) + Dt.rgb;
  // the white grows out of the cloud (2026-12-13): an uneven billowed line, big slow lumps with smaller ones on them, that the deck's
  // dense billows reach past and its thin gaps fall short of; near the line the white keeps the cloud's light and shade, deeper it is paper
  vec3 paper = vec3(.968, .966, .962);
  float lump = flow(vec2(ds0.x / 560., 3.1), uZ * .22).x * 90. + flow(vec2(ds0.x / 210., 7.7), uZ * .35).x * 40. + flow(vec2(ds0.x / 85., 1.3), uZ * .5).x * 14.;
  float edge = 430. + lump - 110. * side * side, dens = deckAt(dp, 2.).a;
  float calm = smoothstep(edge - 150., edge + 50., ds0.y + 110. * (dens - .5));
  vec3 wcol = mix(mix(paper, D.rgb + paper * (1. - D.a), .5), paper, smoothstep(edge - 20., edge + 220., ds0.y));
  col = mix(col, wcol, calm);
  o = vec4(col, 1.);
}`;

export function createFootSky(cv, IMG) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  const stub = { size() {}, draw() {}, ok: false };
  if (!gl) { console.warn('CUMULO footer: WebGL2 is not available'); return stub; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(P, 0, 'aP'); gl.linkProgram(P);
  if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P));
  const U = {}; for (let i = 0, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(P, i).name; U[nm] = gl.getUniformLocation(P, nm); }
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const MAXT = gl.getParameter(gl.MAX_TEXTURE_SIZE), an = gl.getExtension('EXT_texture_filter_anisotropic');
  function tex(img, premul) {
    let src = img; const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if (Math.max(w, h) > MAXT) { const s = MAXT / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.floor(w * s); c.height = Math.floor(h * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); src = c; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!premul);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }
  const TL = tex(IMG.land), TD = tex(IMG.deck, true), TS = tex(IMG.shade);

  let W = 0, H = 0, k = 1, VX = 0, VY = 0, VW = 1440, VH = 900;
  let clock = 0, zc = 0, last = null, agS = 1;
  function size(vx, vy, vw, vh, kk) {
    VX = vx; VY = vy; VW = vw; VH = vh; k = kk;
    W = cv.width = Math.round(vw * k); H = cv.height = Math.round(vh * k);
  }
  const f1 = (n, v) => { if (U[n] != null) gl.uniform1f(U[n], v); };

  /* p: arrival, 0 (deck below the frame, land a touch nearer) to 1 (settled); t: seconds (any clock); v: scroll speed (screens/s) */
  function draw({ p = 1, t = 0, v = 0 } = {}) {
    if (!W) return;
    const dt = last == null ? 0 : clamp(t - last, 0, .1); last = t;
    const ag = 1 + 1.6 * Math.min(1.5, Math.abs(v) * 1.6);
    agS += (ag - agS) * (1 - Math.exp(-dt * (ag > agS ? 3 : 1.1)));
    clock += dt * agS; zc += dt * .05 * agS;
    const pp = clamp(p), e = ease(pp), oe = 1 - Math.pow(1 - pp, 3);
    const cover = Math.max(1, VW / 1440, VH / 900), ls = SET.s * cover * (ARR.land + (1 - ARR.land) * e);
    gl.viewport(0, 0, W, H); gl.useProgram(P); gl.bindVertexArray(va);
    gl.uniform2f(U.uRes, W, H); f1('uK', k); f1('uVX', VX); f1('uVY', VY);
    f1('uLS', ls); gl.uniform4f(U.uLT, SET.x, SET.y, LAND.tent[0], LAND.tent[1]);
    f1('uZ', zc + 2.3); f1('uAmp', 9 + 7 * clamp((agS - 1) / 1.6));
    f1('uLift', ARR.lift * (1 - oe)); f1('uDS', ARR.deck + (1 - ARR.deck) * oe); f1('uForm', .55 * (1 - e));
    // the wind: a slow sway along it, never far (the render has 220 px to spare on each side)
    gl.uniform2f(U.uSway, Math.sin(clock * .045 + 1.1) * 26 + Math.sin(clock * .11) * 6, Math.cos(clock * .037) * 7);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TL); gl.uniform1i(U.uL, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, TD); gl.uniform1i(U.uD, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TS); gl.uniform1i(U.uS, 2);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.activeTexture(gl.TEXTURE0);
  }
  // jump the drift clock (tests, or to start the footer somewhere other than where the last visit left it)
  function seek(sec) { clock = sec; zc = sec * .05; last = null; }
  return { size, draw, seek, ok: true };
}

/* the footer's words, in stage px (1440 x 900), with the site's own classes. Drop this into the footer scene next to
   <canvas id="fcv" class="full"></canvas>. The label sits on the land (white); the wordmark and the columns on the cloud. */
export function footerHTML({ wordmark = true } = {}) {
  const L = (x, y, txt, st = '') => `<div class="ab l12 fo" style="left:${x}px;top:${y}px;color:rgba(0,0,0,.5);${st}">${txt}</div>`;
  return `
  <div class="ab l12 ft1 wt" style="left:16px;top:120px">08 — Until the next one</div>
  ${wordmark ? '<div class="ab fo" id="fwm" style="left:0;top:560px;width:1440px;text-align:center;font:200 180px/1 Poppins;letter-spacing:4px;color:#112D50;white-space:nowrap">CUMULO</div>' : ''}
  ${L(16, 770, 'Explore')}<div class="ab fo" style="left:16px;top:794px;display:flex;flex-direction:column"><a class="b14s ul" href="#occasions">Tents</a><a class="b14s ul" href="#planner">Planner</a><a class="b14s ul" href="#venues">Venues</a><a class="b14s ul" href="#words">Journal</a></div>
  ${L(476, 770, 'Visit')}<div class="ab b14s fo" style="left:476px;top:794px">Harbour Barn, Quay Road<br>Saltgrass Bay</div>
  ${L(800, 770, 'Talk to a planner')}<div class="ab fo" style="left:800px;top:794px;display:flex;flex-direction:column"><a class="b14s ul" href="tel:+14015550144">+1 (401) 555 0144</a><a class="b14s ul" href="mailto:hello@cumulo.events">hello@cumulo.events</a></div>
  <a class="ab l12 fo ul" href="#top" style="left:1180px;top:770px;width:244px;text-align:right">Back to the sky ↑</a>
  ${L(1180, 846, '© 2026 Cumulo Tented Events', 'width:244px;text-align:right')}`;
}
