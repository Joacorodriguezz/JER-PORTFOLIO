/**
 * Capa de "boceto" sobre el retrato terminado. Un canvas WebGL la dibuja opaca y la tinta la va
 * agujereando: donde hay tinta se ve el retrato de abajo. El campo de tinta es un canvas 2D chico.
 */
const F = 256;
const VERT = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D field,sketch;uniform float full,step_;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.3+7.)*.28+n(p*5.1+3.)*.17;}
void main(){
  float k=fbm(v*vec2(11.,9.))-.5;
  float f=texture2D(field,v).r;
  f+=k*.55*smoothstep(.02,.3,f);
  f=max(f,smoothstep(0.,.5,full*1.75-v.y-.25+k*.5));
  float wet=smoothstep(.40,.43,f);
  vec2 j=(vec2(n(v*14.+step_*9.),n(v*14.-step_*5.))-.5)*.0045;
  float line=texture2D(sketch,v+j).r;
  line*=.72+.45*n(v*260.);
  float a=1.-wet;
  gl_FragColor=vec4(vec3(line)*a,a);
}`;

export interface Ink {
  stamp(x: number, y: number, r: number): void;
  coverage(): number;
  render(time: number, full: number): void;
}

export function createInk(canvas: HTMLCanvasElement, svg: SVGSVGElement): Ink | null {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;

  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uFull = u('full');
  const uStep = u('step_');
  gl.uniform1i(u('field'), 0);
  gl.uniform1i(u('sketch'), 1);

  const texture = (unit: number, src: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  };

  const field = document.createElement('canvas');
  field.width = field.height = F;
  const fc = field.getContext('2d', { willReadFrequently: true })!;
  fc.fillRect(0, 0, F, F);
  fc.globalCompositeOperation = 'lighter';

  texture(1, drawSketch(svg));
  texture(0, field);
  gl.activeTexture(gl.TEXTURE0);

  // Puntos de muestra dentro de la silueta: con ellos se calcula cuánto falta.
  const outline = longestSubpath(svg.querySelector('#jr-d')!.getAttribute('d')!);
  const samples: number[] = [];
  const shape = new Path2D(outline);
  for (let y = 4; y < F; y += 8) for (let x = 4; x < F; x += 8) if (fc.isPointInPath(shape, x * 8, y * 8)) samples.push(y * F + x);

  let drops: { x: number; y: number; r: number; t: number }[] = [];
  let dirty = false;
  let last = '';
  let prev = 0;

  return {
    stamp: (x, y, r) => void drops.push({ x: x * F, y: y * F, r: r * F, t: 0 }),
    coverage() {
      const px = fc.getImageData(0, 0, F, F).data;
      return samples.reduce((n, i) => n + (px[i * 4] > 105 ? 1 : 0), 0) / (samples.length || 1);
    },
    render(time, full) {
      const dt = Math.min(0.05, time - prev);
      prev = time;
      // Cada gota suma tinta de a poco: el borde se expande como papel que absorbe.
      for (const d of drops) {
        const g = fc.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
        const a = Math.min(1, dt * 2.6);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        fc.fillStyle = g;
        fc.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
        d.t += dt;
        dirty = true;
      }
      drops = drops.filter((d) => d.t < 0.55);

      const size = Math.round(Math.min(1400, canvas.clientWidth * Math.min(devicePixelRatio, 1.5)));
      const step = Math.floor(time * 6) % 8;
      const key = `${size}|${step}|${full.toFixed(3)}`;
      if (!dirty && key === last) return;
      last = key;
      if (canvas.width !== size) {
        canvas.width = canvas.height = size;
        gl.viewport(0, 0, size, size);
      }
      if (dirty) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, field);
      dirty = false;
      gl.uniform1f(uFull, full);
      gl.uniform1f(uStep, step);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

function longestSubpath(d: string) {
  return d.split(/(?=M)/).reduce((a, b) => (b.length > a.length ? b : a), '');
}

/** Retrato en líneas, con las guías de construcción de un dibujo a medio hacer. */
function drawSketch(svg: SVGSVGElement) {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d')!;
  x.fillRect(0, 0, S, S);
  x.scale(S / 2048, S / 2048);
  x.lineJoin = x.lineCap = 'round';
  const d = (sel: string) => [...svg.querySelectorAll(sel)].map((e) => e.getAttribute('d')!);
  const line = (p: Path2D, w: number, a: number) => {
    x.lineWidth = w;
    x.strokeStyle = `rgba(255,255,255,${a})`;
    x.stroke(p);
  };
  // Guías
  const g = new Path2D();
  g.ellipse(1040, 800, 400, 520, 0, 0, 7);
  g.moveTo(1520, 640);
  g.ellipse(1050, 640, 470, 470, 0, 0, 7);
  g.moveTo(1055, 60); g.lineTo(1075, 1480);
  for (const y of [690, 940, 1080]) { g.moveTo(520, y); g.lineTo(1600, y - 14); }
  g.moveTo(200, 1960); g.lineTo(1070, 1290); g.lineTo(1900, 1960);
  line(g, 4, 0.36);
  // Contornos, con una segunda pasada corrida como lápiz
  const main = new Path2D([...d('#jr-d'), ...d('.mouth'), ...d('.brow')].join(' '));
  line(main, 6, 0.95);
  x.save();
  x.translate(7, -6);
  line(main, 3, 0.35);
  x.restore();
  return c;
}
