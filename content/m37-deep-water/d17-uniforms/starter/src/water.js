// A vertex shader can make its own screen-filling triangle. No mesh file.
import { pigments } from './pigment.js';

export const vertex = `#version 300 es
void main() {
  float x = gl_VertexID == 1 ? 3.0 : -1.0;
  float y = gl_VertexID == 2 ? 3.0 : -1.0;
  gl_Position = vec4(x, y, 0.0, 1.0);
}`;

// Each helper answers a question about one fragment. The two views
// share the same program. The rehearsal camera comes in much closer.
export function fragment(strip, closeUp) {
  return `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform float uHeat;
out vec4 colour;

${pigments()}

${
  strip
    ? `uniform sampler2D uCurrent;
vec3 drift(float u) {
  return textureLod(uCurrent, vec2(clamp(u, 0.0, 1.0), 0.5), 0.0).rgb;
}`
    : `vec3 drift(float u) {
  return vec3(0.54, 0.62, 0.70);
}`
}

float sq(float x) { return x*x; }
float hash(vec2 p) {
  vec3 r = fract(vec3(p.xyx) * vec3(.1271,.1069,.1137));
  r += dot(r, r.yzx + 19.75);
  return fract((r.x + r.y) * r.z);
}
float plume(float value, float spread) {
  return spread / (spread + value * value);
}
float wave(float x, float t) {
  return .4*sin(x*2.6 + t*.8) + .25*sin(x*5.5 - t) + .16*sin(x*14.0 + t*1.3);
}

// Marine snow. Each tile contains a single dust mote with its own size.
float mote(vec2 p, float time, float radius) {
  p.y -= time;
  p.x += sin(.35 * p.y + time)*.23;
  vec2 seed = floor(p);
  float light = hash(seed);
  vec2 spot = .15 + .7*vec2(hash(seed+17.8),hash(seed+4.3));
  vec2 r = fract(p) - spot;
  float d = dot(r,r);
  return (.25+.75*light)*smoothstep(.42,.95,light) * (1.0-smoothstep(0.0,radius*radius,d));
}

// Local space for one swimmer. y=0 is its skirt. Pulsing the width and
// height in opposite directions compresses the bell as it swims.
vec3 jelly(vec2 p, float phase, float direction, float kind, float radius) {
  float t = uTime * 1.1 + phase;
  float angle = direction + .10*sin(.83*t);
  float c = cos(angle), s = sin(angle);
  p = mat2(c,s,-s,c) * p / radius;
  float pulse = pow(.5 + .5*sin(2.2*t),2.0);
  p.y -= .19*pulse;
  p.x /= .95+.11*pulse;
  p.y /= 1.04-.15*pulse;

  float dist = length(p - vec2(0,.12));
  vec3 dye = pigment(kind,uHeat);
  vec3 glow = mix(dye,vec3(1.0),.56);
  vec3 aura = dye * (.25+.15*uHeat) * exp(-.95*dist*dist);
  vec3 lit = aura;
  if (abs(p.x)>2.0 || p.y>1.25 || p.y< -3.55) return lit;

  // The dome is thin at the top, intensely luminous along its rim.
  float x = p.x;
  float a = asin(clamp(x,-.999,.999));
  float skirt = .075*cos(3.0*a) + .047*sin(13.0*a+t) - .08
              - .16*sqrt(max(0.0,1.0-x*x));
  vec2 cap = vec2(x,max(p.y+.04,0.0)/.86);
  float d = length(cap)-1.0;
  float aa = max(.006,1.0/(uSize.y*radius));
  float cover = 1.0-smoothstep(-aa,aa,max(d,skirt-p.y));
  float rim = plume(d,.00042) * smoothstep(skirt-.06,skirt+.09,p.y);
  float lace = plume(p.y-skirt,.0015) * (1.0-smoothstep(.94,1.025,abs(x)));
  float pane = sqrt(max(.0001,1.0-dot(cap,cap)));
  float longitudes = atan(x,max(.009,pane));
  float stripe = pow(max(0.0,cos(13.0*longitudes+.48*sin(12.0*p.y+t))),12.0);
  float bloom = exp(-6.8*sq(d+.065));
  float glare = plume(length((cap-vec2(-.31,.60))*vec2(.55,1.3)),.018);
  float dots = mote(vec2(a*10.0,p.y*11.0),0.0,.27) * smoothstep(-.7,-.24,d);

  vec3 membrane = dye*(.105+.37*bloom+.32*stripe+.35*(1.0-pane));
  membrane += glow*(1.28*glare+.94*dots+.16*stripe);
  lit += cover*membrane + glow*(.91*rim+.83*lace);
  lit += dye*.42*plume(p.y-skirt,.028)*(1.0-smoothstep(.88,1.09,abs(x)));
  // Four glowing organs under the translucent cap.
  for(int i=0;i<4;i++){
    float k = float(i)-1.5;
    vec2 o = (p-vec2(.25*k,.14-.06*abs(k)+.02*sin(t+k))) * vec2(1.0,.62);
    float g = length(o);
    lit += cover*(glow*.55*plume(g-.084,.0007) + dye*.30*plume(g,.008));
  }

  // The sampled wave bends the filaments as it travels down the body.
  if(p.y<.06){
    float v = max(0.0,.045-p.y);
    vec3 flow = drift(v*.285);
    float bend = (.54-flow.r + .72*(flow.g-.60) + .055*sin(t*1.5+3.0*v))
               * min(1.0,v) * (1.0+.15*v);
    float root = smoothstep(.02,.26,v);
    for(int i=0;i<10;i++){
      float n=float(i);
      float seed=sin(32.18*n+phase);
      float anchor=(n-4.5)/5.1;
      float lengthOfArm=.66+(1.1-abs(anchor))*2.12+.44*seed;
      float taper=1.0-smoothstep(.24*lengthOfArm,lengthOfArm,v);
      float path = anchor*(1.0-.17*v) + bend
        + (.027+.022*v)*sin(v*(5.2+.86*seed)-t*1.9+n)
        + .16*(flow.b-.70)*n*.2;
      float thread = x-path;
      float w = aa*.82+.007+.007*sin(n+v*3.1);
      lit += root*taper*(.36+.30*seed) * (glow*.89*plume(thread,w*w) + dye*.20*plume(thread,12.0*w*w));
    }
    for(int i=0;i<3;i++){
      float n=float(i)-1.0;
      float curl = sin(12.0*v-t*3.1+n*2.5);
      float seam = bend + n*.245 + .075*sin(5.0*v-t+n)+.045*curl;
      float w = (.064+.032*curl+.011*cos(31.0*v+t+n))*(1.0-smoothstep(.15,2.3,v));
      float f = abs(x-seam)-w;
      float band = .47*plume(f,.00049)+.19*(1.0-smoothstep(-aa,aa,f));
      lit += root*(1.0-smoothstep(.22,1.7+.45*n,v))*mix(dye,glow,.42+.34*curl)*band;
    }
  }
  lit = mix(aura,lit,1.0-smoothstep(1.65,2.0,abs(x)));
  return mix(aura,lit,1.0-smoothstep(1.06,1.25,p.y));
}

void main() {
  vec2 uv = gl_FragCoord.xy/uSize;
  vec2 p = (gl_FragCoord.xy - .5*uSize)/uSize.y;
  float w = uSize.x/uSize.y;
  float t = uTime;
  float depth = 1.0-uv.y;
  float shift = wave(p.x*1.2,t)*.05;
  float shaft = (p.x-.19)/(1.0+depth*.53) + .008*sin(t*.52);
  float rays = .58 + .26*wave(shaft*6.2,t*.34)
               + .19*wave(shaft*17.0,t*.53) + .09*sin(151.0*shaft+t);
  float surface=pow(max(0.0,1.0-depth),3.2) * (.37+1.00*rays);
  vec3 blue=vec3(.017,.035,.107) + vec3(.013,.106,.18)*uv.y;
  vec3 light=mix(vec3(.055,.45,.57),vec3(.19,.33,.72),uHeat);
  vec3 scene=blue + light*(surface*.96+pow(uv.y,12.0)*(.33+.23*rays));
  float swell=wave((p.x+.03*t)*4.2,t);
  scene += vec3(.13,.56,.71)*.42*plume(depth-.013-.012*swell,.0001);
  // Ridges far below. The near rock travels a little faster.
  float bank = abs(uv.x-.5);
  for (int i=0;i<3;i++) {
    float j=float(i);
    float z=p.x*6.0+j*2.0+.008*t*j;
    float ridge=.12+.54*bank*bank + .051*wave(z,.45*j) + .012*wave(5.2*z,j) - j*.08;
    scene=mix(scene,vec3(.016,.056,.156)*(1.05-.32*j),.67*(1.0-smoothstep(-.004,.004,uv.y-ridge)));
  }
  vec2 q = p + vec2(shift*.1,0);
  float snow=mote(q*27.0,t*.27,.067) + .63*mote(q*12.0,t*.37,.068);
  scene+=vec3(.25,.69,.98)*snow*(.47+.23*uHeat);
  float span=min(1.0,w*1.11);
  ${
    closeUp
      ? `scene += .30*jelly(p-vec2(.35*w,.05),3.4,-.32,.25,.073*span);
  scene += .45*jelly(p-vec2(-.34*w,-.17),4.2,.27,.62,.066*span);
  scene += jelly(p-vec2(.016*sin(t),.183+.018*cos(t*.76)),.75,.21,.1,.226*span);`
      : `scene *= .74;
  scene += jelly(p-vec2(-.355*w+.016*sin(t*.64),.18+.027*cos(t*.72)),1.35,.29,.0,.137*span);
  scene += .92*jelly(p-vec2(.363*w+.012*sin(.43*t),-.021+.045*cos(.69*t)),3.0,-.31,.94,.116*span);
  scene += .38*jelly(p-vec2(.31*w,.295+.012*sin(.7*t)),2.5,-.26,.18,.056*span);
  scene += .29*jelly(p-vec2(-.398*w,-.23+.02*cos(t)),4.4,.31,.72,.067*span);`
  }

  scene+=vec3(.28,.73,1.0)*.31*mote(q*6.0,t*.23,.060);
  scene *= 1.0-.20*smoothstep(.28,.74,length(uv-.5));
  colour=vec4(1.0-exp(-1.16*scene),1.0);
}`;
}
