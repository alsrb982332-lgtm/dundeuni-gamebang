/* 19차 E-7: 카메라 영상을 WebGL 캔버스 1장에 — 거울(좌우 반전)·화면 꽉 채우기·요술 거울·색깔 마법을 셰이더 하나로
   외모 보정(갸름하게·눈 키우기·피부 보정)은 넣지 않음 — 웃기고 귀여운 변신만. 번쩍임 없음 */

const VS = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`
const FS = `precision mediump float;
varying vec2 v;
uniform sampler2D tex; uniform vec2 k; uniform int mode; uniform float t; uniform vec2 c; uniform float amp; uniform vec2 px;
vec3 hsv2rgb(vec3 h){ vec3 q = clamp(abs(mod(h.x*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); return h.z*mix(vec3(1.),q,h.y); }
vec3 at(vec2 uv){ vec2 s = vec2(.5) + (uv - vec2(.5)) * k; s.x = 1. - s.x; return texture2D(tex, s).rgb; }
float luma(vec3 x){ return dot(x, vec3(.299,.587,.114)); }
void main(){
  vec2 uv = v;
  if (mode == 1 || mode == 2) {
    vec2 d = uv - c; d.x *= px.y / px.x; float r = length(d); float R = .34;
    if (r < R && r > .0001) { float q = r / R; float f = mode == 1 ? pow(q, 1.6) : pow(q, .55); vec2 dd = d * (f / q); dd.x /= px.y / px.x; uv = c + dd; }
  } else if (mode == 3) { uv.y = c.y + (uv.y - c.y) * .72; }
  else if (mode == 4) { uv.x += sin(uv.y * 22. + t * 3.) * (.008 + amp * .03); uv.y += sin(uv.x * 16. + t * 2.) * .004; }
  else if (mode == 5) { uv.y = 1. - uv.y; }
  else if (mode == 9) { uv.x += sin(uv.y * 18. + t * 1.6) * .006; uv.y += cos(uv.x * 14. + t * 1.3) * .005; }
  vec3 col = at(uv);
  if (mode == 6) {
    vec3 pc = floor(col * 4. + .5) / 4.;
    float e = abs(luma(at(uv + vec2(px.x, 0.))) - luma(at(uv - vec2(px.x, 0.)))) + abs(luma(at(uv + vec2(0., px.y))) - luma(at(uv - vec2(0., px.y))));
    col = pc * (1. - smoothstep(.12, .3, e) * .85);
  } else if (mode == 7) {
    vec3 pc = floor(col * 5. + .5) / 5.;
    float n = fract(sin(dot(floor(gl_FragCoord.xy / vec2(2., 7.)), vec2(12.9898, 78.233))) * 43758.5453);
    col = mix(vec3(1., .98, .93), pc, .82 + .18 * n);
  } else if (mode == 8) {
    col = mix(col, hsv2rgb(vec3(fract(uv.y * .8 + t * .05), .55, 1.)), .32);
  } else if (mode == 9) {
    float ca = .5 + .5 * sin((uv.x + uv.y) * 30. + t * 2.);
    col = col * vec3(.55, .82, 1.05) + vec3(0., .05, .12) + ca * .06;
  } else if (mode == 10) {
    col = col * vec3(.7, .78, .98) * .92 + vec3(0., .02, .08);
  }
  gl_FragColor = vec4(col, 1.);
}`

export class GLMirror {
  private gl: WebGLRenderingContext
  private tex: WebGLTexture
  private u: Record<string, WebGLUniformLocation | null> = {}
  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, alpha: false }) as WebGLRenderingContext | null
    if (!gl) throw new Error('webgl')
    this.gl = gl
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s }
    const pr = gl.createProgram()!
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr)
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link')
    gl.useProgram(pr)
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    for (const n of ['tex', 'k', 'mode', 't', 'c', 'amp', 'px']) this.u[n] = gl.getUniformLocation(pr, n)
    this.tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, this.tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.uniform1i(this.u.tex, 0)
  }
  /** 영상 한 장 그리기. center = 얼굴 가운데(캔버스 0~1) */
  draw(video: HTMLVideoElement, mode: number, t: number, center: { x: number; y: number }, amp: number, k: { kx: number; ky: number }) {
    const gl = this.gl, cv = this.canvas
    gl.viewport(0, 0, cv.width, cv.height)
    gl.bindTexture(gl.TEXTURE_2D, this.tex)
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video) } catch { return }
    gl.uniform2f(this.u.k, k.kx, k.ky)
    gl.uniform1i(this.u.mode, mode)
    gl.uniform1f(this.u.t, t)
    gl.uniform2f(this.u.c, center.x, center.y)
    gl.uniform1f(this.u.amp, amp)
    gl.uniform2f(this.u.px, 1 / cv.width, 1 / cv.height)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  dispose() { try { this.gl.getExtension('WEBGL_lose_context')?.loseContext() } catch { /* 무시 */ } }
}
