  // The WebGL pass: scanline light, mask and curved frame as images at screen resolution. Drawn once per change, not per frame.
  const CRT_VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
  const CRT_FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uEy, uPhase, uAmt, uSN, uSW, uMode, uMaskMode, uMaskOn, uLineBend;
uniform int uWarp;
uniform float uR, uD, uL, uRW, uRH, uSX0, uSY0, uCorner, uRAsp;
uniform sampler2D uMask;
uniform vec2 uMaskSize;
float gauss(float d, float s) { return exp(-(d * d) / (2.0 * s * s)); }
float profile(float f, float s, float win) {
  float sum = 0.0;
  for (int k = 0; k < 4; k++) {
    float d = f + ((float(k) + 0.5) / 4.0 - 0.5) * win - 0.5;
    sum += gauss(d, s) + gauss(d - 1.0, s) + gauss(d + 1.0, s);
  }
  return min(1.0, sum / 4.0);
}
vec3 maskAt(vec2 p) { return texture2D(uMask, (mod(p, uMaskSize) + 0.5) / uMaskSize).rgb; }
vec3 smoothAt(vec2 mp) {
  vec2 m0 = floor(mp), fr = mp - m0;
  vec3 top = mix(maskAt(m0), maskAt(m0 + vec2(1.0, 0.0)), fr.x);
  vec3 bot = mix(maskAt(m0 + vec2(0.0, 1.0)), maskAt(m0 + vec2(1.0, 1.0)), fr.x);
  return mix(top, bot, fr.y);
}
vec2 warp(vec2 c) {
  if (uWarp != 2) return c;
  float dx = 2.0 * c.x * uSX0, dy = 2.0 * c.y * uSY0;
  float a = dx * dx + dy * dy + uD * uD, b = uD * (uD + uR), cc = uD * uD + 2.0 * uD * uR;
  float disc = b * b - a * cc;
  if (disc < 0.0) return c * 4.0;
  float t = cc / (b + sqrt(disc));
  float k = uL - uD * (t - 1.0);
  if (k <= 1e-6) return c * 4.0;
  return vec2(dx * t * uL / k / uRW, dy * t * uL / k / uRH);
}
void main() {
  vec2 pix = vec2(gl_FragCoord.x - 0.5, uRes.y - gl_FragCoord.y - 0.5);
  vec2 c = (pix + 0.5) / uRes - 0.5;
  vec2 s = warp(c);
  float cov;
  if (uCorner > 0.0) {
    vec2 q = vec2(abs(s.x) * uRAsp - (0.5 * uRAsp - uCorner), abs(s.y) - (0.5 - uCorner));
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uCorner;
    cov = clamp(0.5 - d * uRes.y, 0.0, 1.0);
  } else {
    cov = clamp((0.5 - abs(s.x)) * uRes.x + 0.5, 0.0, 1.0) * clamp((0.5 - abs(s.y)) * uRes.y + 0.5, 0.0, 1.0);
  }
  float f = fract(((uLineBend > 0.5 ? s.y : c.y) + 0.5) * uEy + uPhase);
  float v = 1.0 - uAmt * (1.0 - profile(f, uMode > 0.5 && uMode < 1.5 ? uSW : uSN, uEy / uRes.y));
  if (uMode > 2.5) v = 1.0;
  if (uMode > 3.5) cov = 1.0;
  vec3 col = vec3(v * cov);
  if (uMaskOn > 0.5) {
    if (uWarp == 2 && uMaskMode > 0.5) {
      vec2 bend = vec2(s.x - warp(vec2(c.x, 0.0)).x, s.y - warp(vec2(0.0, c.y)).y) * uRes;
      col *= smoothAt(pix + bend);
    } else col *= maskAt(pix);
  }
  gl_FragColor = vec4(col, 1.0);
}`;
  const CRT_UNIFORMS = ['uRes', 'uEy', 'uPhase', 'uAmt', 'uSN', 'uSW', 'uMode', 'uMask', 'uMaskSize', 'uMaskOn', 'uWarp', 'uMaskMode', 'uLineBend', 'uR', 'uD', 'uL', 'uRW', 'uRH', 'uSX0', 'uSY0', 'uCorner', 'uRAsp'];
  const crtGl = { canvas: null, gl: null, uniforms: null, maskTexture: null, maskTile: null, broken: false };

  function crtGlInit() {
    if (crtGl.gl) return true;
    if (crtGl.broken) return false;
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true });
      if (!gl) throw new Error('no WebGL');
      const precision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
      if (!precision || precision.precision < 16) throw new Error('no highp float in fragment shaders');
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        return shader;
      };
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, CRT_VERTEX));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, CRT_FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const uniforms = {};
      CRT_UNIFORMS.forEach(name => { uniforms[name] = gl.getUniformLocation(program, name); });
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
        .forEach(([name, value]) => gl.texParameteri(gl.TEXTURE_2D, name, value));
      gl.uniform1i(uniforms.uMask, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); if (crtGl.canvas === canvas) crtGlFail('context lost'); });
      Object.assign(crtGl, { canvas, gl, uniforms, maskTexture: texture });
      return true;
    } catch (error) { crtGlFail(error.message || error); return false; }
  }
  function crtGlFail(reason) {
    if (!crtGl.broken) console.warn('[delve] WebGL unavailable (' + reason + '); drawing the CRT scanlines, mask and frame on a 2D canvas instead, which is slower when settings change');
    crtGl.broken = true;
    crtGl.gl = null;
    if (crt) { crt.mapsKey = ''; crt.frameKey = ''; crt.layerKeys = {}; }   // drawn again by the 2D fallback
    requestCrtLayout();
  }
  // Forgotten before it is let go, so the lost context does not count as a failure.
  function crtGlStop() {
    const { canvas, gl } = crtGl;
    Object.assign(crtGl, { canvas: null, gl: null, uniforms: null, maskTexture: null, maskTile: null });
    if (!canvas) return;
    if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.width = canvas.height = 0;
  }
  // A layer's canvas is sized (which clears it) before WebGL draws it; the fallback leaves the old layer (and its size) until the new one is ready.
  function crtSizeLayer(element, width, height) {
    if (crtGl.broken) return;
    element.width = width; element.height = height;
  }
  // targets: [context, mode] pairs; each is drawn by the shader and copied into the 2D context.
  function crtGlRender(p, targets) {
    if (!crtGlInit()) return crtSoftRender(p, targets);
    const { canvas, gl, uniforms } = crtGl;
    try {
      if (canvas.width !== p.W || canvas.height !== p.H) { canvas.width = p.W; canvas.height = p.H; }
      gl.viewport(0, 0, p.W, p.H);
      gl.uniform2f(uniforms.uRes, p.W, p.H);
      gl.uniform1f(uniforms.uEy, p.ey);
      gl.uniform1f(uniforms.uPhase, p.phase);
      gl.uniform1f(uniforms.uAmt, p.amt);
      gl.uniform1f(uniforms.uSN, p.sN);
      gl.uniform1f(uniforms.uSW, p.sW || p.sN);
      gl.uniform1i(uniforms.uWarp, p.warp ? 2 : 0);
      gl.uniform1f(uniforms.uMaskMode, p.warp && p.maskBend ? 1 : 0);
      gl.uniform1f(uniforms.uLineBend, p.lineBend ? 1 : 0);
      if (p.warp) {
        const w = p.warp;
        gl.uniform1f(uniforms.uR, w.R); gl.uniform1f(uniforms.uD, w.D); gl.uniform1f(uniforms.uL, w.L);
        gl.uniform1f(uniforms.uRW, w.w); gl.uniform1f(uniforms.uRH, w.h); gl.uniform1f(uniforms.uSX0, w.sx0); gl.uniform1f(uniforms.uSY0, w.sy0);
      }
      gl.uniform1f(uniforms.uCorner, p.corner);
      gl.uniform1f(uniforms.uRAsp, p.W / p.H);
      if (p.maskTile) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, crtGl.maskTexture);
        if (crtGl.maskTile !== p.maskTile) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.maskTile); crtGl.maskTile = p.maskTile; }
        gl.uniform2f(uniforms.uMaskSize, p.maskTile.width, p.maskTile.height);
      }
      for (const [ctx, mode] of targets) {
        gl.uniform1f(uniforms.uMode, mode);
        gl.uniform1f(uniforms.uMaskOn, p.maskTile && mode === CRT_MODE_MASK ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(canvas, 0, 0);
      }
      return !gl.isContextLost();
    } catch (error) { crtGlFail(error.message || error); return false; }
  }

