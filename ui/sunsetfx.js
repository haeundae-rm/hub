// 🌇 가을 노을 (2027-01-02 소장님: 벚꽃, 윤슬은 지금 그림이 낫고 노을만 새 그림) — herofx.js 가 부름
//   해가 수평선에 걸리고 구름 아래쪽이 물들며, 물결 기울기를 계산해 해를 비추는 물결만 빛남 (WebGL)
//   그래픽 가속이 없는 PC 면 null → 예전 노을(seasonfx.js)로. 그리기가 느리면 저절로 덜 촘촘하게
const FS = `precision highp float;uniform vec2 R;uniform float T,hz,sx,S,tx;
float H(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
float F(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*N(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float W(vec2 q,float k){float s=N(q*vec2(.8,1.1)+vec2(T*.22,T*.5))*1.;s+=N(mat2(.9,.43,-.43,.9)*q*2.2+vec2(-T*.45,T*.7))*.52*k;s+=N(mat2(.82,-.57,.57,.82)*q*4.7+vec2(T*.8,T*.95))*.27*k*k;s+=N(q*9.6+vec2(-T*1.3,T*1.5))*.13*k*k*k;return s;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*S-gl_FragCoord.y)/S;float w=R.x,sea=R.y-hz;vec3 c;float a;float dx=(p.x-sx)/w;
if(p.y<hz){float v=p.y/hz,u=1.-v;
 vec3 lo=vec3(.98,.60,.30),mi=vec3(.72,.33,.34),hi=vec3(.22,.18,.38);c=mix(lo,mi,smoothstep(0.,.34,u));c=mix(c,hi,smoothstep(.26,.8,u));a=mix(.62,.0,smoothstep(.0,1.,pow(u,.72)));
  float near=exp(-abs(dx)*2.4);a*=.62+.38*near;
  float cl=F(vec2(p.x*.0042+T*.0035,p.y*.030+F(vec2(p.x*.003,p.y*.012))*1.6)),den=smoothstep(.47,.74,cl)*smoothstep(.02,.45,v)*(1.-smoothstep(.90,.99,v));
  float lit=smoothstep(.74,.47,cl)*near;vec3 cc=mix(vec3(.20,.15,.30),vec3(1.,.58,.36),clamp(lit*1.2+.18*v,0.,1.));c=mix(c,cc,den*.72);a=mix(a,max(a,.44*smoothstep(0.,.5,v)+.05),den);
  vec2 q=vec2(p.x-sx,(p.y-(hz-9.)));float r=length(q),disk=1.-smoothstep(12.5,14.,r);float gl=exp(-r/46.)*.62+exp(-r/170.)*.30;c=mix(c,vec3(1.,.74,.42),clamp(gl/(a+gl+.001),0.,1.));a=clamp(a+gl*.72,0.,.96);c=mix(c,vec3(1.,.90,.68),disk);a=mix(a,.97,disk);
}else{float d=p.y-hz+.8,z=sea/d,k=clamp(1.25-z*.055,.28,1.);vec2 q=vec2((p.x-sx)/sea*z*3.1,z*6.2);float e=.055+z*.012;
 float h0=W(q,k),hx=W(q+vec2(e,0),k),hy=W(q+vec2(0,e),k);vec2 s=vec2(hx-h0,hy-h0)/e;float y=d/sea;
 vec3 dp=vec3(.065,.085,.19),sk=vec3(.66,.36,.34);
 float fr=clamp(.20+s.y*.34+exp(-y*5.)*.42,0.,1.);fr*=.34+.66*exp(-abs(dx)*3.2);c=mix(dp,sk,fr*.78);c*=1.-.25*y;
 float path=(.022)+y*(.085);float ax=dx/path;float rough=.55;
 float sp=exp(-pow(s.x*1.15-ax*.95,2.)/rough)*exp(-pow(s.y-.62,2.)/.30);
 float cell=mix(1.5,3.4,y);vec2 id=floor(vec2(p.x/(cell*2.3),p.y/cell));float ph=H(id)*6.283,tw=pow(max(0.,sin(T*(1.6+H(id+9.)*3.4)+ph)),5.);
 vec2 cf=fract(vec2(p.x/(cell*2.3),p.y/cell))-.5;float pt=smoothstep(.5,.06,length(cf*vec2(1.,1.25)));
 float gs=exp(-ax*ax*.62)*smoothstep(.0,.05,y);float facet=smoothstep(.30,.86,sp);
 float l=facet*(.26+.18*y)*gs*(1.25)+tw*pt*gs*(.5+facet*.8);vec3 sc=mix(vec3(1.,.80,.50),vec3(1.,.58,.30),y);
 c+=sc*l*(1.05)+sc*exp(-ax*ax*1.1)*(.24)*(1.-y*.55);
 c*=mix(1.,.74,tx);a=.90;a*=smoothstep(0.,1.4,d);}
gl_FragColor=vec4(clamp(c,0.,1.)*a,a);}`;
let gl = null, cv = null, pr = null, bad = false, Z = 1;
function ready() {
  if (bad) return false; if (gl && !gl.isContextLost()) return true;
  cv = document.createElement('canvas'); gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: true }); if (!gl) { bad = true; return false; }
  const sh = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('노을 그림', gl.getProgramInfoLog(pr)); bad = true; gl = null; return false; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  return true;
}
export function makeSunset(g, W, H, mode, sea) {
  if (!ready()) return null;
  const u = n => gl.getUniformLocation(pr, n); let t = 20 + Math.random() * 40, n = 0, sum = 0;
  const size = () => {
    const S = Math.min(1.5, window.devicePixelRatio || 1) * Z; cv.width = Math.round(W * S); cv.height = Math.round(H * S); gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(u('R'), W, cv.height / S); gl.uniform1f(u('hz'), sea); gl.uniform1f(u('sx'), W * (W > 700 ? .62 : .66)); gl.uniform1f(u('S'), S); gl.uniform1f(u('tx'), W < 950 ? 1 : 0);
  };
  const frame = () => {
    if (gl.isContextLost()) { if (!ready()) return; size(); }
    const a = performance.now(); t += .033; gl.uniform1f(u('T'), t); gl.drawArrays(gl.TRIANGLES, 0, 3); g.clearRect(0, 0, W, H); g.drawImage(cv, 0, 0, W, H);
    sum += performance.now() - a; if (++n === 30) { if (sum / n > 12 && Z > .5) { Z *= .75; size(); } n = sum = 0; }
  };
  size(); return { frame, W, H, sea };
}
