import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, cancelRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Html5Audio} from 'remotion';
import {BRIGHT, FINAL, SCENE, VERT} from './shader';
import {choreo, shakeAt} from './camera';

const W = 1080, H = 1920;
const loadImg = (src: string) => new Promise<HTMLImageElement>((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('missing ' + src)); i.src = staticFile(src);
});
type GLState = {render: (t: number, f: number, plate: HTMLImageElement) => void};
const init = async (cv: HTMLCanvasElement): Promise<GLState> => {
  const gl = cv.getContext('webgl2', {preserveDrawingBuffer: true, antialias: false})!;
  if (!gl) throw new Error('WebGL2 unavailable: render with --gl=angle or --gl=swangle');
  const sh = (type: number, s: string) => { const x = gl.createShader(type)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)!); return x; };
  const prog = (fs: string) => { const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)!); return p; };
  const P = [prog(SCENE), prog(BRIGHT), prog(FINAL)];
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (mip = false) => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
  const target = (w: number, h: number, mip: boolean) => { const t = tex(mip); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const fb = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return {t, fb, w, h}; };
  const plateT = tex(), skyT = tex(), moonT = tex(true);
  const A = target(W, H, false), B = target(W / 2, H / 2, true);
  const up = (t: WebGLTexture, s: TexImageSource) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); };
  up(skyT, await loadImg('sky.png')); up(moonT, await loadImg('moon.jpg')); gl.generateMipmap(gl.TEXTURE_2D);
  const bind = (p: WebGLProgram, n: string, u: number, t: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(p, n), u); };
  return {render: (t, f, plate) => {
    gl.activeTexture(gl.TEXTURE0);
    up(plateT, plate);
    const cam = choreo(f);
    const go = (i: number, fb: WebGLFramebuffer | null, w: number, h: number, set: (p: WebGLProgram, u: (n: string, v: number) => void) => void) => {
      const p = P[i]; gl.useProgram(p); const u = (n: string, v: number) => gl.uniform1f(gl.getUniformLocation(p, n), v); u('T', t); set(p, u);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    
    go(0, A.fb, W, H, (p, u) => { bind(p, 'plate', 0, plateT); bind(p, 'skyM', 1, skyT); bind(p, 'moonT', 2, moonT); gl.uniform2f(gl.getUniformLocation(p, 'Mc'), cam.moon[0], cam.moon[1]); u('Mr', cam.mr); u('trail', cam.trail); u('ct', cam.ct); u('cover', cam.cover); u('starA', cam.stars); u('rise', cam.rise); u('lit', cam.lit); u('spin', cam.spin); u('ecl', cam.ecl); u('bolt', cam.bolt); gl.uniform2f(gl.getUniformLocation(p, 'C'), cam.c[0], cam.c[1]); u('Wd', cam.w); u('rot', cam.rot); gl.uniform1fv(gl.getUniformLocation(p, 'M'), shakeAt(Math.floor(f / 2))); });
    go(1, B.fb, B.w, B.h, (p) => bind(p, 'src', 0, A.t));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.generateMipmap(gl.TEXTURE_2D);
    go(2, null, W, H, (p, u) => { bind(p, 'src', 0, A.t); bind(p, 'br', 1, B.t); u('lake', cam.lake); u('wl', (790 - cam.c[1]) / (cam.w * 16 / 9) + 0.5); u('moonK', 1);
      for (const k of ['lit', 'blur', 'split', 'ring', 'ringA', 'invert', 'kal', 'flash', 'dark', 'pulse', 'tk'] as const) u(k, cam[k]);
      const q = [(cam.moon[0] - cam.c[0]) / cam.w, (cam.moon[1] - cam.c[1]) / cam.w], cr = Math.cos(cam.rot), sr = Math.sin(cam.rot);
      gl.uniform2f(gl.getUniformLocation(p, 'mp'), cr * q[0] + sr * q[1] + 0.5, (-sr * q[0] + cr * q[1]) * 9 / 16 + 0.5);
      gl.uniform3f(gl.getUniformLocation(p, 'sh'), cam.shx, cam.shy, cam.shr);
      gl.uniform3f(gl.getUniformLocation(p, 'ta'), ...cam.ta); gl.uniform3f(gl.getUniformLocation(p, 'tb'), ...cam.tb); });
    gl.finish();
  }};
};
const Film: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null); const st = useRef<Promise<GLState> | null>(null);
  const [first] = useState(() => delayRender('init'));
  useLayoutEffect(() => {
    let dead = false; const h = delayRender('frame ' + f, {timeoutInMilliseconds: 120000});
    if (!st.current) st.current = init(ref.current!);
    Promise.all([st.current, loadImg(`plates/${String(choreo(f).plate).padStart(4, '0')}.jpg`)])
      .then(([g, img]) => { if (!dead) g.render(f / fps, f, img); continueRender(first); continueRender(h); }).catch(cancelRender);
    return () => { dead = true; continueRender(h); };
  }, [f, fps, first]);
  return <canvas ref={ref} width={W} height={H} style={{width: '100%', height: '100%'}} />;
};
export const Reel: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: 'black'}}>
    <Film />
    <Html5Audio src={staticFile('music.wav')} />
  </AbsoluteFill>
);
