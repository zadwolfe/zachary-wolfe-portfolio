// Hero: one shape, raymarched on a coarse grid and ordered-dithered to a single blue.
const still = matchMedia('(prefers-reduced-motion:reduce)'), hero = document.querySelector('.dither')
let CELL = 2, slow = 0 // finer dots, coarser if the device can't keep up
const FRAG = `precision highp float;
uniform vec2 R,M;uniform float T,K,A,B,F;
float b2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float b4(vec2 a){return b2(a*.5)*.25+b2(a);}
float b8(vec2 a){return b4(a*.5)*.25+b2(a);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float ext(float d,float z,float h){vec2 w=vec2(d,abs(z)-h);return min(max(w.x,w.y),0.)+length(max(w,0.));}
float code(vec3 p){vec2 q=vec2(abs(p.x),p.y);
 float d=min(seg(q,vec2(.5,.46),vec2(.98,0.)),seg(q,vec2(.5,-.46),vec2(.98,0.)));
 d=min(d,seg(p.xy,vec2(-.17,-.6),vec2(.17,.6)));return ext(d-.085,p.z,.13)-.03;}
float lid(){float b=fract(T*.21);return 1.-.93*smoothstep(.035,0.,abs(b-.5));}
float eye(vec3 p){float o=lid();vec2 q=vec2(p.x,p.y/o);
 float a=max(length(q+vec2(0.,.62)),length(q-vec2(0.,.62)))-1.2;
 float rim=ext(abs(a)-.05,p.z,.1)-.025;
 float ball=max(length(p)-.56,a*min(o,1.)+.02);
 float l=1e3;for(int i=0;i<5;i++){float x=(float(i)-2.)*.3;vec2 s=vec2(x,(sqrt(max(1.44-x*x,0.))-.62)*o+.07);l=min(l,seg(p.xy,s,s+vec2(x*.32,.23*(.35+.65*o))));}
 return min(min(rim,ball),ext(l-.028,p.z,.03)-.012);}
float horn(vec3 p){p.xy=rot(-.22)*p.xy;p.x+=.12;
 float s=clamp((p.x+.55)/1.15,0.,1.),r=mix(.15,.6,s*s*.65+s*.35);
 float l=length(p.yz),d=max(abs(l-r)-.035,abs(p.x-.02)-.57)*.72;
 d=min(d,ext(l-.2,p.x+.68,.15)-.03);
 d=min(d,ext(seg(p.xy,vec2(-.5,-.15),vec2(-.4,-.68))-.075,p.z,.06)-.03);
 for(int i=0;i<3;i++){float f=fract(T*.45+float(i)/3.),R1=.28+f*.5;vec3 c=p-vec3(.5+f*.62,0.,0.);
  d=min(d,length(vec2(length(c.yz)-R1,c.x))-.03*sin(f*3.14159));}
 return d;}
float shape(vec3 p,float i){return i<.5?code(p):i<1.5?eye(p):horn(p);}
float map(vec3 p){return K<=0.?shape(p,A):K>=1.?shape(p,B):mix(shape(p,A),shape(p,B),K);}
void main(){vec2 g=gl_FragCoord.xy,u=(2.*g-R)/min(R.x,R.y*1.25);
 float sw=sin(K*3.14159);u+=sw*.05*vec2(sin(u.y*9.+T*3.),cos(u.x*9.-T*3.));
 float eyeW=A>.5&&A<1.5?1.-K:B>.5&&B<1.5?K:0.;
 mat2 Y=rot((sin(T*.5)*.5+M.x*.45)*(1.-eyeW*.55)+sw*1.2),X=rot(sin(T*.37)*.14-M.y*.3);
 vec3 o=vec3(u*1.36,2.4),d=vec3(0.,0.,-1.);float t=0.,h=1.,near=9.;vec3 p;
 for(int i=0;i<56;i++){p=o+d*t;p.yz=X*p.yz;p.xz=Y*p.xz;h=map(p);near=min(near,h);if(h<.003||t>4.8)break;t+=h*.82;}
 float ink=0.;
 if(h<.01){vec2 e=vec2(.004,0.);vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
  vec3 L=normalize(vec3(-.5,.75,.75));L.yz=X*L.yz;L.xz=Y*L.xz;vec3 V=vec3(0.,0.,1.);V.yz=X*V.yz;V.xz=Y*V.xz;
  float lit=max(dot(n,L),0.),edge=1.-max(dot(n,V),0.);
  ink=.94-lit*.82+pow(edge,2.)*.45;
  if(eyeW>.5&&length(p)<.575){vec3 look=normalize(vec3(M.x*.5+sin(T*.6)*.22,M.y*.35,1.));float a=acos(clamp(dot(normalize(p),look),-1.,1.));
   float fib=.5+.5*sin(atan(dot(p,vec3(0.,1.,0.))-look.y*.56,p.x-look.x*.56)*22.);
   float ir=a<.27?1.:a<.62?.42+.4*fib+smoothstep(.5,.62,a)*.5:.1+edge*.4;
   if(distance(normalize(p),normalize(look+vec3(-.16,.2,0.)))<.1)ir=0.;ink=ir;}
 }else{ink=.2*exp(-near*16.)*(1.+sw*1.5);}
 ink*=F;gl_FragColor=ink>b8(g)+.015?vec4(.2,.275,.96,1.):vec4(0.);}`

if (hero) {
  const c = hero.querySelector('canvas'), gl = c.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false })
  const stats = [...document.querySelectorAll('[data-shape]')], pause = document.querySelector('.pause')
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); return x }
  let pr, loc, ok = false
  if (gl) {
    pr = gl.createProgram()
    sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')
    const f = sh(gl.FRAGMENT_SHADER, FRAG); gl.linkProgram(pr); ok = gl.getProgramParameter(pr, gl.LINK_STATUS)
    if (!ok) console.error(gl.getShaderInfoLog(f))
  }
  if (ok) {
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    loc = Object.fromEntries(['R', 'M', 'T', 'K', 'A', 'B', 'F'].map(n => [n, gl.getUniformLocation(pr, n)]))
    let a = 0, b = 0, k = 1, t = still.matches ? 1 : 0, fade = still.matches ? 1 : 0, hold = 0, last = 0, raf = 0, seen = true, stopped = still.matches, mx = 0, my = 0, tx = 0, ty = 0
    const mark = () => stats.forEach((s, i) => s.classList.toggle('on', i === b))
    const go = i => { if (i === b) return; if (stopped) { a = b = i; k = 1; mark(); draw(); return } if (k < 1) a = k > .5 ? b : a; else a = b; b = i; k = 0; hold = 0; mark() }
    const size = () => { const r = hero.getBoundingClientRect(); c.width = Math.ceil(r.width / CELL); c.height = Math.ceil(r.height / CELL); c.style.width = c.width * CELL + 'px'; c.style.height = c.height * CELL + 'px'; gl.viewport(0, 0, c.width, c.height); draw() }
    const draw = () => { const e = k * k * (3 - 2 * k); gl.uniform2f(loc.R, c.width, c.height); gl.uniform2f(loc.M, mx, my); gl.uniform1f(loc.T, t); gl.uniform1f(loc.K, k >= 1 ? 1 : e); gl.uniform1f(loc.A, a); gl.uniform1f(loc.B, b); gl.uniform1f(loc.F, fade); gl.drawArrays(gl.TRIANGLES, 0, 3) }
    const frame = now => {
      raf = 0; if (stopped || !seen) return
      raf = requestAnimationFrame(frame)
      if (now - last < 32) return
      const gap = now - last, dt = Math.min(gap / 1000, .06); last = now
      if (CELL < 3 && gap < 400 && (slow = Math.max(0, slow + (gap > 55 ? 1 : -.5))) > 12) { CELL = 3; size() }
      t += dt; fade = Math.min(1, fade + dt * 1.1); k = Math.min(1, k + dt / 1.1); hold += dt; mx += (tx - mx) * .08; my += (ty - my) * .08
      if (hold > 5) go((b + 1) % 3)
      draw()
    }
    const run = () => { if (!raf && !stopped && seen) raf = requestAnimationFrame(frame) }
    new ResizeObserver(size).observe(hero)
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() }).observe(hero)
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2 }, { passive: true })
    stats.forEach((s, i) => { s.addEventListener('pointerenter', e => e.pointerType === 'mouse' && go(i)); s.addEventListener('click', () => go(i)); s.addEventListener('focus', () => go(i)) })
    const label = () => { pause.textContent = stopped ? 'Play' : 'Pause'; pause.setAttribute('aria-label', (stopped ? 'Play' : 'Pause') + ' background animation') }
    pause.hidden = false; label()
    pause.addEventListener('click', () => { stopped = !stopped; fade = 1; label(); draw(); run() })
    mark(); run()
  }
}

// Contact: a growth curve drawn in code characters. Runs briefly when seen, and again when the pointer moves over it.
const ascii = document.querySelector('.ascii')
if (ascii) {
  const x = ascii.getContext('2d'), W = 11, H = 17, ramp = ' .:-=+<>/{}$#'
  let t = 4, until = 0, last = 0, raf = 0, w, h
  const draw = () => {
    x.clearRect(0, 0, w, h); x.font = '500 13px ui-monospace,Menlo,Consolas,monospace'; x.fillStyle = '#3346f5'
    const cols = w / W, rows = h / H
    for (let i = 0; i < cols; i++) {
      const u = i / cols, top = .9 - .74 * u ** 2.1 - .055 * Math.sin(u * 13 - t * 1.3) - .025 * Math.sin(u * 31 + t * 2)
      for (let j = 0; j < rows; j++) {
        const dep = j / rows - top; if (dep < 0) continue
        const v = Math.max(0, 1 - dep * 2.1) * (.62 + .38 * Math.sin(i * .55 + j * .9 - t * 2.2)) * Math.min(1, u * 1.7)
        const ch = ramp[Math.min(ramp.length - 1, Math.floor(v * ramp.length))]
        if (ch !== ' ') { x.globalAlpha = .25 + v * .75; x.fillText(ch, i * W, j * H + 13) }
      }
    }
  }
  const size = () => { const d = Math.min(devicePixelRatio, 2); w = ascii.clientWidth; h = ascii.clientHeight; ascii.width = w * d; ascii.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); draw() }
  const frame = now => { raf = 0; if (now > until) return; raf = requestAnimationFrame(frame); if (now - last < 66) return; t += .066; last = now; draw() }
  const wake = ms => { if (still.matches) return; until = performance.now() + ms; raf ||= requestAnimationFrame(frame) }
  new ResizeObserver(size).observe(ascii)
  new IntersectionObserver(([e]) => e.isIntersecting ? wake(4800) : until = 0, { threshold: .3 }).observe(ascii)
  ascii.parentElement.addEventListener('pointermove', () => wake(1500), { passive: true })
}
