/* 01 The descent, drawn with WebGL2: one camera pointing straight down at the tent.
   The first frame is the approved reference frame (tools/frame/build.py): the valley photo graded to its low golden light, the
   clearing's tent where it always was and a second, three-peak tent in the meadow above, and the reference's own clouds, lifted
   out one by one. Two photos of the same place are nested (the valley, and the clearing at its true scale and place), so the zoom
   never cuts. Each cloud has an altitude f (a share of the camera's starting height); seen from a camera falling straight down its
   scale is z(1-f)/(1-fz), so it grows, slides outward from the tent and thins out as the camera reaches it.
   The clouds move like real cloud: the body holds, the cloud drifts with the wind, the thin edges curl outward and dissolve; as the
   camera falls they swell, are carried outward from the tent and break into wisps instead of fading. Edges are soft and uneven. The land under a cloud is softened in proportion to its density. After landing, paper mist rises over
   the tent in two layers: the fold into 02. */
import { clamp, sm, ease } from './util.js?v=1';

export const CAM = { cx: 720, cy: 435 };      // the tent stays on this point the whole way down
const HI_A = [2520, 1350], HI_S = .375;       // valley photo (3x, graded to the reference): the meadow point under the tent, and its scale at rest
const MID_T = [994, 516], MID_S = .2355;      // clearing photo: the tent's centre, and its scale at rest (the tent is 126 px wide)
export const Z_END = 5.6;                     // zoom on landing: the tent is about 705 px wide
export const camZ = (p) => Math.exp(Math.log(Z_END) * (1 - Math.cos(Math.PI * clamp(p))) / 2);
/* the reference frame's clouds: sprite, centre and width at rest in stage px from the tent (tools/frame/build.py writes these) */
const FR = [
  { s: 'd00', x: -40, y: 226, w: 980 }, { s: 'f01', x: 352.0, y: -263.5, w: 574.6 }, { s: 'f02', x: -535.1, y: -189.5, w: 592.9 },
  { s: 'f03', x: 637.5, y: -365.7, w: 381.9 }, { s: 'f04', x: -649.4, y: -354.6, w: 364.5 }, { s: 'f05', x: 524.5, y: 19.3, w: 448.2 },
  { s: 'f06', x: -248.8, y: -395.0, w: 316.5 }, { s: 'f07', x: 700.1, y: -121.2, w: 257.2 }, { s: 'f08', x: -634.1, y: 210.0, w: 364.5 },
  { s: 'f09', x: -191.0, y: -127.4, w: 222.3 }, { s: 'f10', x: 109.8, y: -92.8, w: 161.3 }, { s: 'f11', x: 211.8, y: -92.0, w: 166.5 },
  { s: 'f12', x: -599.4, y: -32.0, w: 261.6 }, { s: 'f13', x: -50.2, y: -89.2, w: 165.7 }, { s: 'f14', x: -506.2, y: 355.9, w: 161.3 },
  { s: 'f15', x: -429.9, y: -59.2, w: 129.9 },
];
export const CLOUD_SPRITES = FR.map((o) => o.s);
/* altitude: the deck under the heading is closest to the lens, so it slides away first and takes the words with it; the small
   puffs over the tent are high too, so the camera passes through them on the way down */
const ALT = { d00: .62, f01: .44, f02: .4, f03: .5, f04: .47, f05: .38, f06: .55, f07: .5, f08: .45, f09: .64, f10: .7, f11: .6, f12: .42, f13: .74, f14: .52, f15: .58 };
/* the deck under the heading (d00, tools/deck/deck.py) is the user's own thin, broken cloud: a loose group, see-through, so the
   words read over it; its edges are the photo's own wisps, so the drawn puffs stay off it (pf) */
export const CLOUDS = FR.map((o, i) => ({ ...o, f: ALT[o.s], a: o.s === 'd00' ? .5 : 1, pf: o.s === 'd00' ? 0 : 1, d: o.s === 'd00' ? 0 : 16 + (i % 4) * 7, text: o.s === 'd00' ? 1 : 0, sh: o.w > 300 && o.s !== 'd00' ? 1 : 0 }))
  .sort((a, b) => a.f - b.f).map((o, i) => ({ ...o, ph: o.text ? 0 : i * 1.93, A: o.text ? 10 : 22 + 26 * o.f }));
export const HEAD = CLOUDS.find((o) => o.text === 1);
const cScale = (o, z) => z * (1 - o.f) / Math.max(.02, 1 - o.f * z);
/* how near the camera has come to a cloud's layer (0 at rest, 1 in it), and how far that has spread it (0..1) */
export const nearOf = (o, z) => clamp(o.f * (z - 1) / (1 - o.f));
export const spreadOf = (n) => sm(0, .8, Math.pow(n, .65));
const SUN = [-420, 110];   // shadow offset on the land per unit of altitude (the sun is low, on the right)
/* the paper mist after landing: a front of veils in two layers that rise 110 and 90 px as they fade in (Stillform's fold) */
const MIST = [
  { s: 've0', x: 60, dy: 0, w: 1000, r: 0 }, { s: 'vh', x: 560, dy: -36, w: 1150, r: 180 }, { s: 've3', x: 1020, dy: 6, w: 1000, r: 0 }, { s: 'vh', x: 1460, dy: -24, w: 1000, r: 180 },
  { s: 'vh', x: 250, dy: 120, w: 1250, r: 0, L: 1 }, { s: 've0', x: 820, dy: 140, w: 1050, r: 180, L: 1 }, { s: 'vh', x: 1320, dy: 110, w: 1200, r: 0, L: 1 },
];
const mistY = (q) => 1080 - 1560 * ease(q);

/* ---------------- shaders ---------------- */
const VS = `#version 300 es
in vec2 aP; uniform vec2 uRes, uO; uniform vec4 uM; out vec2 vUV;
void main(){ vUV = aP; vec2 px = uO + aP.x * uM.xy + aP.y * uM.zw; gl_Position = vec4(px.x / uRes.x * 2. - 1., 1. - px.y / uRes.y * 2., 0., 1.); }`;
const FS_IMG = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform float uA, uBias;
void main(){ o = texture(uTex, vUV, uBias) * uA; }`;
const FS_SHADOW = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform float uA, uBias;
void main(){ o = vec4(0., 0., 0., texture(uTex, vUV, uBias).a * uA); }`;
/* a cloud as smoke, the way real cloud moves: its dense body holds still and only breathes; the whole cloud drifts slowly with the
   wind; its thin edges keep curling outward from its middle and dissolving as they go. The outward flow is one noise field zooming
   out from the cloud's middle forever (three octaves of the same field cross-faded in log scale), so it has no seams, no cycle and
   never doubles the picture. As the camera falls the cloud breaks into wisps and parts from the tent; scrolling speeds the flow.
   Edges are soft and uneven: thin parts are read from a wider, randomly turned sample.
   Units: uSize is the sprite at rest in stage px; uQ the quad's size over it; uE how far the cloud has swelled */
const FS_CLOUD = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o;
uniform sampler2D uTex; uniform float uA, uBias, uT, uZ, uAmp, uQ, uE, uD, uS, uP; uniform vec2 uSize, uPos, uWind;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 3; i++) { s += a * vn(p); p = p * 2.07 + vec2(5.2, 1.3); a *= .5; } return s; }
float flowN(vec2 p, float base, float z, vec2 k){
  float f = fract(z), s = 0., ws = 0.;
  for (int i = 0; i < 3; i++) { float a = (float(i) + f) / 3., w = sin(3.14159 * a); s += w * fbm(p / (base * exp2(float(i) + f)) + k); ws += w; }
  return s / ws;
}
void main(){
  vec2 lp = (vUV - .5) * uSize * uQ;                    // stage px from the cloud's middle (at rest scale)
  vec2 wp = lp + uPos;                                   // stage px from the tent
  vec2 sp = lp - uWind * uT;                             // the air the cloud sits in, carried by the wind
  // where the cloud is thin: its edge
  float ab = texture(uTex, lp / (uSize * uE) + .5, uBias + 3.).a;
  float e = 1. - smoothstep(.12, .85, ab);
  // the edge curls outward; the body only breathes
  vec2 D = (vec2(flowN(sp, 110., uZ, vec2(0.)), flowN(sp, 110., uZ, vec2(17.3, 9.1))) - .5) * uAmp * (.18 + .82 * e);
  vec2 tc = (lp - D) / (uSize * uE) + .5;
  // the edge is not a line: it breaks into many small puffs that roll outward and thin away. A wide soft sample spreads the cloud's
  // density past its outline; small puff noise flowing out from the middle decides where that density gathers
  float rn = fbm(sp / 70. + 3.);
  vec4 cs = texture(uTex, tc, uBias);
  vec4 cw = texture(uTex, tc, uBias + 3.) * .2;
  float R1 = 34. + 16. * rn + 14. * uD, ra = rn * 12.57; vec2 un = 1. / (uSize * uE);
  for (int i = 0; i < 6; i++) { float a = ra + float(i) * 1.0472; vec2 dv = vec2(cos(a), sin(a));
    cw += texture(uTex, tc + dv * R1 * un, uBias + 2.5) * .07 + texture(uTex, tc + dv.yx * vec2(1., -1.) * R1 * .5 * un, uBias + 2.) * .063; }
  // small puffs at two sizes, rolling out from the middle; each is lit on its sun side, so it reads as a cloudlet
  float pf = flowN(sp, 22., uZ * 1.5, vec2(31., 7.));
  float pfS = flowN(sp + vec2(5., -1.3), 22., uZ * 1.5, vec2(31., 7.));
  float pf2 = flowN(sp, 8., uZ * 1.8, vec2(3., 19.));
  float pv = pf * .68 + pf2 * .32 + .3 * (cw.a - .35);
  float puff = smoothstep(.45, .6, pv);
  float aE = clamp(cw.a * 2.3, 0., 1.) * (puff * .95 + .22 * smoothstep(.55, .72, pf2));
  float ez = (1. - smoothstep(.25, .9, cs.a)) * uP;       // the outline zone: where the cloud is thin
  float aN = mix(cs.a, max(cs.a * .5, aE), ez);
  vec3 col = mix(cs.rgb / max(cs.a, 1e-3), cw.rgb / max(cw.a, 1e-3), ez * .85);
  col *= mix(1., mix(.8, 1.12, clamp(.5 - (pfS - pf) * 9., 0., 1.)), ez);
  vec4 c = vec4(col * aN, aN);
  // the thin edge dissolves as it flows out; the descent breaks the cloud into wisps, opening from the tent outward
  float nE = flowN(sp * 1.2, 65., uZ * 1.1, vec2(11., 4.)) * .8;
  float clr = 1. - smoothstep(120., 560., length(wp) * uS);
  float th = .22 + (1.05 + .6 * clr) * uD;
  c *= smoothstep(th - .2, th + .2, nE + c.a * (1.05 - .45 * uD));
  o = c * uA;
}`;
/* the frame: the land softened under each cloud (from the land's own mip chain), the clouds over it, paper below the mist front */
const FS_COMP = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D uG, uC; uniform vec2 uRes; uniform float uP0, uP1, uPaper;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec4 c = texture(uC, uv);
  vec3 g = textureLod(uG, uv, 1.8 * smoothstep(0., .85, c.a)).rgb;
  vec3 col = g * (1. - c.a) + c.rgb;
  float y = uRes.y - gl_FragCoord.y;
  col = mix(col, vec3(240. / 255.), uPaper * clamp((y - uP0) / (uP1 - uP0), 0., 1.));
  o = vec4(col, 1.);
}`;

export function createHero(cv, IMG) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  let k = 1, c = 1, VX = 0, VY = 0, VW = 1440, VH = 900, W = 0, H = 0, G = null, CB = null;
  let FT = 0, FZ = 0, lastT = null, agS = 1;   // the drift's clock and the edges' outward flow (in octaves); both run faster while the page scrolls
  const stub = { size() {}, draw() {}, cloudPos: (o) => ({ S: 1, X: CAM.cx + o.x, Y: CAM.cy + o.y, c: 0 }), cover: () => c };
  if (!gl) { console.warn('CUMULO: WebGL2 is not available'); return stub; }

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  function prog(fs) {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
    return { p, u };
  }
  const P = { img: prog(FS_IMG), shd: prog(FS_SHADOW), cld: prog(FS_CLOUD), comp: prog(FS_COMP) };
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  /* textures: premultiplied, mipmapped; anything larger than the GPU allows is scaled down first */
  const MAXT = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  function tex(img) {
    let src = img, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if (Math.max(w, h) > MAXT) { const s = MAXT / Math.max(w, h), cvs = document.createElement('canvas'); cvs.width = Math.floor(w * s); cvs.height = Math.floor(h * s); cvs.getContext('2d').drawImage(img, 0, 0, cvs.width, cvs.height); src = cvs; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { t, w, h };
  }
  const T = {};
  for (const key of ['hg', 'ma', ...CLOUD_SPRITES, 'vh', 've0', 've3']) if (IMG[key] && (IMG[key].naturalWidth || IMG[key].width)) T[key] = tex(IMG[key]);

  function target(w, h, mips) {
    const t = gl.createTexture(), lv = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, lv, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, fb, del() { gl.deleteFramebuffer(fb); gl.deleteTexture(t); } };
  }

  /* the canvas covers the window; stage px -> canvas px, with a cover scale c about the stage centre when the window is wider or taller */
  function size(vx, vy, vw, vh, kk) {
    VX = vx; VY = vy; VW = vw; VH = vh; k = kk; c = Math.max(1, vw / 1440, vh / 900);
    const w = Math.round(vw * k), h = Math.round(vh * k);
    if (w === W && h === H && G) return;
    W = cv.width = w; H = cv.height = h;
    if (G) { G.del(); CB.del(); }
    G = target(w, h, true); CB = target(w, h, false);
  }
  const KC = () => k * c, OX = () => k * (720 - VX - 720 * c), OY = () => k * (450 - VY - 450 * c);
  const inView = (X, Y, w, h) => {
    const x0 = 720 + (VX - 720) / c, x1 = 720 + (VX + VW - 720) / c, y0 = 450 + (VY - 450) / c, y1 = 450 + (VY + VH - 450) / c, rr = Math.hypot(w, h) / 2;
    return X + rr > x0 && X - rr < x1 && Y + rr > y0 && Y - rr < y1;
  };
  /* one textured quad, centred at stage (X, Y), w x h stage px, turned r degrees */
  function quad(pr, t, X, Y, w, h, r, uni) {
    const kc = KC(), cx = kc * X + OX(), cy = kc * Y + OY(), cs = Math.cos(r * Math.PI / 180), sn = Math.sin(r * Math.PI / 180);
    const ax = w * kc * cs, ay = w * kc * sn, bx = -h * kc * sn, by = h * kc * cs;
    gl.useProgram(pr.p); gl.uniform2f(pr.u.uRes, W, H); gl.uniform2f(pr.u.uO, cx - ax / 2 - bx / 2, cy - ay / 2 - by / 2); gl.uniform4f(pr.u.uM, ax, ay, bx, by);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(pr.u.uTex, 0);
    for (const n in uni) { const v = uni[n], l = pr.u[n]; if (l == null) continue; if (typeof v === 'number') gl.uniform1f(l, v); else gl.uniform2f(l, v[0], v[1]); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const off = (o, mx, my) => [Math.sin(FT * .06 + o.ph) * o.A + mx * 22 * o.f, Math.cos(FT * .05 + o.ph * 1.3) * o.A * .3 + my * 12 * o.f];
  // a cloud's place: perspective, its drift, and as it spreads it is carried further out from the tent
  function cloudPos(o, z, p, mx = 0, my = 0) {
    const S = cScale(o, z), [dx, dy] = off(o, mx, my), n = nearOf(o, z), d = spreadOf(n), kk = 1 + .9 * d * d;
    return { S, X: CAM.cx + (o.x + o.d * p + dx) * S * kk, Y: CAM.cy + (o.y + dy) * S * kk, c: o.f * z, n, d, kk };
  }
  const texelBias = (t, wStage, blurStage) => blurStage <= .3 ? 0 : Math.log2(1 + blurStage * t.w / Math.max(1, wStage));

  function draw({ p, q = 0, t = 0, mx = 0, my = 0, intro = 1, v = 0, mist = true }) {
    if (!G) return;
    const dt = lastT == null ? 0 : clamp(t - lastT, 0, .1); lastT = t;
    // scrolling stirs the smoke: its clock runs up to four times faster and its eddies push further, then it settles
    const vel = Math.min(1.5, Math.abs(v) * 1.6), ag = 1 + 1.6 * vel; agS += (ag - agS) * (1 - Math.exp(-dt * (ag > agS ? 3 : 1.2))); FT += dt * agS;
    const stir = clamp((agS - 1) / 1.6); FZ += dt * .045 * (1 + 1.5 * stir);
    const z = camZ(p) * (1 + .07 * ease(q));
    // ---- the land
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.fb); gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND); gl.clearColor(76 / 255, 90 / 255, 58 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    // the ground leans a touch against the pointer, the clouds with it by their height: depth without moving the camera
    const gx = -mx * 7, gy = -my * 4, cx = CAM.cx + gx, cy = CAM.cy + gy, hs = HI_S * z, ms = MID_S * z;
    if (T.hg) { const w = IMG.hg.naturalWidth * hs, h = IMG.hg.naturalHeight * hs; quad(P.img, T.hg, cx - HI_A[0] * hs + w / 2, cy - HI_A[1] * hs + h / 2, w, h, 0, { uA: 1, uBias: 0 }); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (T.ma) { const w = IMG.ma.naturalWidth * ms, h = IMG.ma.naturalHeight * ms; quad(P.img, T.ma, cx - MID_T[0] * ms + w / 2, cy - MID_T[1] * ms + h / 2, w, h, 0, { uA: 1, uBias: 0 }); }
    // a faint, very soft shade of the larger clouds on the land; it lies on the ground, so it ignores the pointer
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    for (const o of CLOUDS) {
      if (!o.sh || !T[o.s]) continue;
      const tt = T[o.s], g = 1 - o.f, w = o.w * g * z, h = w * tt.h / tt.w, a = .3 * (1 - spreadOf(nearOf(o, z))) * Math.pow(intro, .7), [dx, dy] = off(o, 0, 0);
      const X = CAM.cx + gx + ((o.x + o.d * p + dx) * g + o.f * SUN[0]) * z, Y = CAM.cy + gy + ((o.y + dy) * g + o.f * SUN[1]) * z;
      if (a < .01 || !inView(X, Y, w * 1.3, h * 1.3)) continue;
      quad(P.shd, tt, X, Y, w, h, 0, { uA: a, uBias: texelBias(tt, w, 14 + 6 * z) });
    }
    gl.bindTexture(gl.TEXTURE_2D, G.t); gl.generateMipmap(gl.TEXTURE_2D);
    // ---- the clouds
    gl.bindFramebuffer(gl.FRAMEBUFFER, CB.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const o of CLOUDS) {
      const tt = T[o.s]; if (!tt) continue;
      const Pp = cloudPos(o, z, p, mx, my), w = o.w * Pp.S, h = w * tt.h / tt.w, d = Pp.d;
      // the smoke: how far its eddies push and how hard the descent throws it outward (stage px at rest scale), how far it swells
      const amp = 30 + 16 * stir + 30 * d, E = 1 + .3 * d;
      const Q = E + 2 * (90 + amp * .7) / Math.min(o.w, o.w * tt.h / tt.w);   // room for the puffs past the outline: nothing is ever clipped
      // it has broken into wisps before the camera reaches it, so the frame never brightens; on arrival the clouds drift in and settle
      const a = o.a * (1 - sm(.4, .9, Pp.n)) * (o.text ? sm(0, .45, intro) : Math.pow(intro, .7));
      let X = Pp.X, Y = Pp.Y;
      if (!o.text && intro < 1) { const e = (1 - intro) * .45 * o.f; X += (X - CAM.cx) * e; Y += (Y - CAM.cy) * e; }
      if (a < .01 || !inView(X, Y, w * Q, h * Q)) continue;
      quad(P.cld, tt, X, Y, w * Q, h * Q, 0, { uA: a, uBias: texelBias(tt, w, 8 * d), uT: FT + o.ph * 7, uZ: FZ + o.ph * .37, uAmp: amp * (o.pf ? 1 : .35), uQ: Q, uE: E, uD: d, uS: Pp.S * Pp.kk, uP: o.pf,
        uWind: [-3.4 - 3 * o.f, .9],
        uSize: [o.w, o.w * tt.h / tt.w], uPos: [o.x, o.y] });
    }
    let Yf = 0;
    if (q > 0 && mist) {   // the paper mist: a front of veils in two layers (off since 2026-12-12: the next section slides up instead)
      Yf = mistY(q); const a1 = sm(0, .18, q), a2 = sm(.05, .35, q);
      for (const m of MIST) {
        const tt = T[m.s]; if (!tt) continue;
        const w = m.w, h = w * tt.h / tt.w, Y = m.L ? Yf + 40 + m.dy + 90 * (1 - a2) : Yf + m.dy + 110 * (1 - a1), X = m.x + Math.sin(t * .09 + m.x * .01) * 30, a = (m.L ? a2 : a1) * .95;
        if (a < .01 || Y - h / 2 > 1500 || Y + h / 2 < -600) continue;
        quad(P.img, tt, X, Y, w, h, m.r, { uA: a, uBias: 0 });
      }
    }
    // ---- the frame
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
    const pc = P.comp; gl.useProgram(pc.p); gl.uniform2f(pc.u.uRes, W, H); gl.uniform2f(pc.u.uO, 0, 0); gl.uniform4f(pc.u.uM, W, 0, 0, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.t); gl.uniform1i(pc.u.uG, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, CB.t); gl.uniform1i(pc.u.uC, 1);
    // below the mist's front the page is paper (stage y Yf+30 .. Yf+280, in canvas px)
    gl.uniform1f(pc.u.uPaper, q > 0 && mist ? 1 : 0); gl.uniform1f(pc.u.uP0, KC() * (Yf + 30) + OY()); gl.uniform1f(pc.u.uP1, KC() * (Yf + 280) + OY());
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.activeTexture(gl.TEXTURE0);
  }
  /* the deck's place at rest in the reference frame (window 1644 x 957, cover 1.0737): the heading's layout belongs to it there */
  const REF_C = 1.0737;
  return { size, draw, cloudPos, cover: () => c, refC: REF_C, clock: () => FT };
}
