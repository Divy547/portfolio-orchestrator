// GLSL for the procedural STRATA scene. Everything is generated: no textures, no models, no downloads.
// OCT (fbm octaves) is injected per quality tier through material.defines.
// Colours are authored in sRGB and written straight out (no colorspace chunk), then lightly tone-mapped.

export const COMMON = /* glsl */ `
float h11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<OCT;i++){ v+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return v; }

// Circuit traces on a grid. Horizontal runs share a row offset and vertical runs share a column
// offset, so segments join into continuous traces with elbows and nodes. Returns (line, pulse, tint).
vec3 circuit(vec2 g, float seed, float t, float w){
  vec2 id=floor(g), f=fract(g);
  float h=h21(id+seed);
  float yo=.3+.4*h11(id.y*7.13+seed), xo=.3+.4*h11(id.x*5.71+seed+3.); // kept off the cell edge so soft glow is never clipped
  // runs three cells long, about a third of them lit: sparse, connected traces rather than a grid of ticks
  float hOn=step(h21(vec2(floor(id.x/3.),id.y)+seed),.32);
  float vOn=step(h21(vec2(id.x,floor(id.y/3.))+seed+5.),.32);
  float dh=abs(f.y-yo), dv=abs(f.x-xo);
  float lh=hOn*max(smoothstep(w,0.,dh), .2*smoothstep(w*5.,0.,dh));
  float lv=vOn*max(smoothstep(w,0.,dv), .2*smoothstep(w*5.,0.,dv));
  float nd=hOn*vOn*smoothstep(w*2.4,0.,length(f-vec2(xo,yo)));
  float line=max(max(lh,lv),nd);
  float ph=fract(dot(id,vec2(.113,.287))+t*.22+h*2.7);
  float pulse=smoothstep(.86,1.,ph)*line;
  return vec3(line,pulse,h11(dot(id,vec2(3.1,7.7))+seed));
}
vec3 filmic(vec3 c){ return 1.-exp(-c*1.15); }
`;

const LIGHT_UNIFORMS = /* glsl */ `
uniform float uTime, uProgress, uCoreY, uFogDensity;
uniform vec3 uViolet, uGold, uDeep, uFog;
`;

// The calm lane (law 7: compose for the layout). The parent tells the scene where the active caption sits;
// the scene dims its own light there so the words always land on a quiet region, and stays bright elsewhere.
// uLane = (centre x, centre y from the top, radius x, radius y) in 0..1 screen units; uLaneAmt fades with the band.
// Fragment shaders only (gl_FragCoord).
const LANE = /* glsl */ `
uniform vec2 uRes; uniform vec4 uLane; uniform float uLaneAmt;
float laneMask(){
  vec2 q = (gl_FragCoord.xy/uRes - vec2(uLane.x, 1.-uLane.y)) / uLane.zw;
  return uLaneAmt*smoothstep(1.,.55,length(q));
}
`;

// ---------- shaft walls: sedimentary strata with glowing circuit veins ----------
export const WALL_VS = /* glsl */ `
uniform float uR;
varying vec2 vUv; varying vec3 vW;
${COMMON}
void main(){
  vUv = uv;
  float ang = uv.x*6.2831853;
  float y = position.y;
  float n = sin(ang*3.+y*.21)*.5 + sin(ang*5.-y*.13+1.7)*.35 + sin(ang*11.+y*.4)*.15;
  float ledge = (h11(floor(y*.55)+11.)-.5)*.9;
  float r = uR*(1.+.09*n) + ledge;
  vec4 w = modelMatrix*vec4(cos(ang)*r, y, sin(ang)*r, 1.);
  vW = w.xyz;
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

export const WALL_FS = /* glsl */ `
${LIGHT_UNIFORMS}
${LANE}
varying vec2 vUv; varying vec3 vW;
${COMMON}
void main(){
  float y = vW.y;
  float dist = distance(vW, cameraPosition);
  float band = floor(y*.55);
  float tone = h11(band+11.);
  float rock = fbm(vec2(vUv.x*34., y*.9));
  float fine = fbm(vec2(vUv.x*90.+7., y*2.4));
  // dark, slightly warm-violet rock; strata tone steps between bands; fine grain on top
  vec3 base = mix(uDeep*.55, uDeep*1.5+vec3(.03,.015,.03), rock*.75+tone*.4) * (.7+.6*fine);
  float by = fract(y*.55);
  float ledgeLine = smoothstep(.05,0.,by);
  float lamp = exp(-dist*.06);
  float coreL = exp(-abs(y-uCoreY)*.03);
  vec3 lit = base*(.1+1.1*lamp) + uGold*.12*coreL*coreL;
  float t = uTime + uProgress*7.;
  vec3 c1 = circuit(vec2(vUv.x*36., y*.8), 1., t, .035);
  vec3 c2 = circuit(vec2(vUv.x*96., y*2.1), 9., t*1.3, .05);
  vec3 tint1 = mix(uViolet, uGold, step(.3,c1.z));
  vec3 tint2 = mix(uViolet, uGold, step(.5,c2.z));
  vec3 em = tint1*(c1.x*(.55+1.2*lamp)+c1.y*3.6) + tint2*(c2.x*.28+c2.y*1.4)*.7;
  em += uGold*ledgeLine*.35*(.2+coreL+lamp*.4);
  vec3 col = (lit + em) * (1. - .86*laneMask());
  float fog = 1.-exp(-pow(dist*uFogDensity,1.6));
  col = mix(col, uFog, fog);
  gl_FragColor = vec4(filmic(col), 1.);
}`;

// ---------- strata plates: horizontal slabs with a hole, the "layers passing the lens" ----------
export const PLATE_VS = /* glsl */ `
uniform float uOuter;
attribute float aInner; attribute float aSeed;
varying vec2 vP; varying float vInner; varying float vSeed; varying vec3 vW;
void main(){
  vP = position.xy*uOuter; vInner = aInner; vSeed = aSeed;
  vec4 w = modelMatrix*instanceMatrix*vec4(vP.x, 0., vP.y, 1.);
  vW = w.xyz;
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

export const PLATE_FS = /* glsl */ `
${LIGHT_UNIFORMS}
${LANE}
uniform float uOuter;
varying vec2 vP; varying float vInner; varying float vSeed; varying vec3 vW;
${COMMON}
void main(){
  float r = length(vP);
  if (r < vInner || r > uOuter) discard;
  float ang = atan(vP.y, vP.x)/6.2831853 + .5;
  float dist = distance(vW, cameraPosition);
  float rim = r - vInner;
  float rock = fbm(vec2(ang*30., r*.8+vSeed*13.));
  vec3 base = mix(uDeep*.5, uDeep*1.7+vec3(.03,.015,.04), rock);
  float lamp = exp(-dist*.06);
  float coreL = exp(-abs(vW.y-uCoreY)*.03);
  float t = uTime + uProgress*7.;
  vec3 c1 = circuit(vec2(ang*40., r*1.3+vSeed*10.), 4.+vSeed, t, .04);
  vec3 c2 = circuit(vec2(ang*104., r*3.1+vSeed*5.), 13.+vSeed, t*1.2, .055);
  vec3 tint1 = mix(uViolet, uGold, step(.3,c1.z));
  vec3 tint2 = mix(uViolet, uGold, step(.5,c2.z));
  float away = smoothstep(0.,.45,rim);
  vec3 em = tint1*(c1.x*(.55+1.2*lamp)+c1.y*3.4)*away + tint2*(c2.x*.28+c2.y*1.3)*.7*away;
  float rimGlow = exp(-rim*5.5)*.55 + smoothstep(.1,0.,rim)*1.7;
  vec3 col = (base*(.1+1.2*lamp) + em + uGold*rimGlow*(.5+.9*lamp) + uViolet*exp(-rim*1.8)*.12*lamp) * (1. - .86*laneMask());
  float fog = 1.-exp(-pow(dist*uFogDensity,1.6));
  col = mix(col, uFog, fog);
  gl_FragColor = vec4(filmic(col), 1.);
}`;

// ---------- the core ----------
export const CORE_VS = /* glsl */ `
varying vec3 vN; varying vec3 vW; varying vec3 vL;
void main(){
  vL = position;
  vec4 w = modelMatrix*vec4(position,1.);
  vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal);
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

export const CORE_FS = /* glsl */ `
uniform float uTime; uniform vec3 uGold, uViolet;
varying vec3 vN; varying vec3 vW; varying vec3 vL;
${COMMON}
void main(){
  vec3 V = normalize(cameraPosition - vW);
  float fres = pow(1.-abs(dot(normalize(vN), V)), 2.2);
  vec2 q = vL.xz*1.6 + vL.y*.9;
  float cells = fbm(q*2.4 + uTime*.12);
  float spark = smoothstep(.55,.9,fbm(q*7.-uTime*.2));
  vec3 hot = mix(uGold, vec3(1.,.93,.8), .3);
  vec3 col = hot*(.55 + .6*cells) + uGold*spark*.9 + uViolet*fres*.5;
  gl_FragColor = vec4(filmic(col), 1.);
}`;

// Camera-facing halo around the core (additive)
export const HALO_VS = /* glsl */ `
uniform float uSize;
varying vec2 vUv;
void main(){
  vUv = position.xy;
  vec4 mv = viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);
  mv.xy += position.xy*uSize;
  gl_Position = projectionMatrix*mv;
}`;

export const HALO_FS = /* glsl */ `
uniform vec3 uGold, uViolet; uniform float uTime;
varying vec2 vUv;
void main(){
  float r = length(vUv)*2.;
  float a = pow(max(0., 1.-r), 2.4);
  float core = pow(max(0., 1.-r*2.2), 2.);
  vec3 col = uGold*a*.85 + uViolet*a*a*.35 + vec3(1.,.93,.8)*core*.7;
  float pulse = .94+.06*sin(uTime*1.3);
  gl_FragColor = vec4(col*pulse, 1.);
}`;

// ---------- particles drifting through the shaft ----------
export const PARTICLE_VS = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime, uPx, uYmin, uH, uRmax, uSize;
uniform vec3 uViolet, uGold;
varying float vA; varying vec3 vC;
void main(){
  float ang = aSeed.x*6.2831853 + uTime*.05*(aSeed.w-.5);
  float rr = sqrt(aSeed.y)*uRmax;
  float y = uYmin + mod(aSeed.z*uH + uTime*(.6+aSeed.w*1.4), uH);
  vec4 mv = viewMatrix*vec4(cos(ang)*rr, y, sin(ang)*rr, 1.);
  gl_Position = projectionMatrix*mv;
  float d = max(-mv.z, .5);
  gl_PointSize = clamp(uSize*uPx*(.5+aSeed.w)*(14./d), 1., 22.*uPx);
  vA = smoothstep(0.,3.,d)*exp(-d*.045)*(.4+.6*aSeed.w);
  vC = mix(uViolet, uGold, step(.55, fract(aSeed.x*7.31)));
}`;

export const PARTICLE_FS = /* glsl */ `
${LANE}
varying float vA; varying vec3 vC;
void main(){
  float r = length(gl_PointCoord-.5)*2.;
  float a = smoothstep(1.,0.,r);
  gl_FragColor = vec4(vC*a*a*vA*1.8*(1. - .9*laneMask()), 1.);
}`;

// ---------- the haze beat: a full-screen veil of lens diffusion that peaks once mid-journey ----------
export const HAZE_VS = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }`;

export const HAZE_FS = /* glsl */ `
uniform float uHaze, uTime, uProgress, uAspect; uniform vec3 uViolet, uGold;
${LANE}
varying vec2 vUv;
${COMMON}
void main(){
  vec2 p = (vUv-.5)*vec2(uAspect,1.);
  float c = fbm(p*2.6 + vec2(uTime*.04, uProgress*3.));
  float v = smoothstep(1.1,.1,length(p));
  float a = uHaze*(.3+.9*c)*(.55+.45*v);
  vec3 col = mix(vec3(.5,.42,.74), uGold, .15)*a*.5*(1. - .9*laneMask());
  gl_FragColor = vec4(col, 1.);
}`;
