export const vertex = `
precision highp float;
attribute vec4 aP0, aM0, aP1, aM1, aS;
uniform vec2 uRes, uO0, uO1, uLook;
uniform vec3 uMouse, uBlast;
uniform float uMix, uTime, uDpr, uG0, uG1, uSide, uScroll, uSmall, uGrain, uHalo, uFlare;
varying vec3 vCol;
varying float vSoft;

// Where a particle is within one shape, and how bright.
vec4 place(vec4 P, vec4 M, vec2 o){
  float kind = floor(P.w + .001);
  vec2 q = P.xy;
  float z = P.z, lum = 1.;
  if (kind == 1.) {
    float f = fract(M.w + uTime*M.z);
    q += M.xy*f;
    q.y += P.z*sin(3.14159*f);
    z = 0.;
    lum = smoothstep(0., .1, f)*(1. - smoothstep(.9, 1., f));
  } else if (kind == 2.) {
    float h = sin(M.x*1.15 + uTime*.5 + M.y*1.1) + .6*sin(M.x*2.3 - uTime*.38 + M.y*2.1) + .28*sin(M.x*4.7 + uTime*.7 - M.y*1.4);
    q.y -= h*M.z*.42;
    lum = (.10 + 1.15*smoothstep(-.5, 1.7, h))*(1. - smoothstep(4.6, 7., M.y));
  } else if (kind == 3.) {
    float a = M.y + uTime*M.z;
    q.x += M.x*cos(a);
    z = sin(a);
    lum = .42 + .58*(z*.5 + .5);
  } else if (kind == 4.) {
    q += uLook*M.x;
  } else if (kind == 5.) {
    float a = M.y + uTime*M.z;
    float d = M.x*sin(a);
    float F = min(uRes.x, uRes.y)*1.5;
    float k = F/(F - d);
    q = vec2(P.x + M.x*cos(a)*k, P.y*k);
    z = d/F*2.2;
    lum = clamp(.62 + z*.75, .18, 1.);
    if (M.w > 0.) lum *= .22 + 1.1*pow(.5 + .5*sin(uTime*2.6 - M.w*6.283), 5.);
  } else if (kind == 6.) {
    float a = M.y + uTime*M.z;
    vec2 e = M.x*vec2(cos(a), sin(a)*M.w);
    q += vec2(e.x*cos(P.z) - e.y*sin(P.z), e.x*sin(P.z) + e.y*cos(P.z));
    z = sin(a);
    lum = .55 + .45*z;
  } else {
    lum = 1. - M.x;
  }
  return vec4(o + q, z, lum);
}

float dotSize(vec4 P, vec4 M, float usual){
  float kind = floor(P.w);
  if (kind == 0. && M.z > 0.) return M.z/uGrain;
  if (kind == 2.) return usual*M.w;
  return usual;
}

void main(){
  vec4 a = place(aP0, aM0, uO0);
  vec4 b = place(aP1, aM1, uO1);

  // Each particle leaves at its own moment, so shapes dissolve instead of sliding.
  float e = clamp(uMix*1.55 - aS.x*.55, 0., 1.);
  e = e*e*(3. - 2.*e);
  float air = sin(3.14159*e);
  vec2 p = mix(a.xy, b.xy, e);
  float z = mix(a.z, b.z, e);
  float lum = mix(a.w*uG0, b.w*uG1, e);
  // Some shapes are built from dust that lights up on its way in.
  lum += air*uFlare*(.15 + .85*aS.y*aS.y);
  // On phones the dust crosses the text on its way, so it dims until it arrives.
  lum *= 1. - uSmall*.72*sin(3.14159*pow(uMix, .8));
  float tint = mix(fract(aP0.w), fract(aP1.w), e);

  float far = min(uRes.x, uRes.y);
  vec2 n = p/far*3.;
  vec2 swirl = vec2(sin(n.y*2.1 + uTime*.5 + aS.y*5.) + .6*sin(n.x*3.3 - uTime*.3),
                    cos(n.x*2.3 - uTime*.4 + aS.z*5.) + .6*cos(n.y*2.9 + uTime*.35));
  p += swirl*air*far*(.05 + .13*aS.y);
  p += vec2(sin(uTime*(.6 + aS.y) + aS.z*40.), cos(uTime*(.5 + aS.z) + aS.y*40.))*(.35 + air*3.);

  float usual = mix(1.3, 2.5, aS.z*aS.z);
  float size = mix(dotSize(aP0, aM0, usual), dotSize(aP1, aM1, usual), e)*(1. + z*.4) + air*aS.y*1.6;
  float soft = clamp(abs(z) - .25, 0., .7);

  // One in twelve is loose dust, in front of and behind everything.
  if (aS.w < .083) {
    float d = aS.w*12.;
    p = vec2(fract(aS.x + uTime*.0022*(1. + d)), fract(aS.y + sin(uTime*.05 + aS.x*20.)*.012 - uScroll*(.05 + .22*d)))*uRes*1.08 - uRes*.04;
    size = mix(1.4, uSmall > .5 ? 5. : 8., d*d);
    lum = mix(.26, .05, d)*(.6 + .4*sin(uTime*.7 + aS.x*50.));
    soft = d;
    tint = .6;
  }

  // The cursor parts the dust.
  vec2 m = p - uMouse.xy;
  float r = length(m) + .001;
  float push = exp(-r*r/6200.)*uMouse.z;
  p += m/r*push*(16. + 48.*aS.y);
  lum *= 1. + push*1.2;
  // A click sends a ring through it.
  vec2 k = p - uBlast.xy;
  float kr = length(k) + .001;
  float wave = exp(-pow((kr - uBlast.z*760.)/70., 2.))*(1. - smoothstep(.0, 1.5, uBlast.z))*step(.001, uBlast.z);
  p += k/kr*wave*46.;
  lum *= 1. + wave*1.4;

  gl_Position = vec4(p.x/uRes.x*2. - 1., 1. - p.y/uRes.y*2., 0., 1.);
  if (uHalo > .5) { size = mix(16., 34., aS.y); soft = 1.; lum *= .05; }
  gl_PointSize = max(1., size*uGrain*uDpr);

  float s = smoothstep(aS.y*.62, aS.y*.62 + .38, uSide);
  vec3 pale = mix(vec3(.62,.86,1.), vec3(1.,.70,.83), s);
  vec3 deep = mix(vec3(.10,.42,1.), vec3(1.,.14,.50), s);
  vec3 c = mix(vec3(.96,.97,1.), pale, smoothstep(0., .5, tint));
  c = mix(c, deep, smoothstep(.42, .95, tint));
  vCol = c*lum;
  vSoft = soft;
}`

export const fragment = `
precision mediump float;
varying vec3 vCol;
varying float vSoft;
void main(){
  float d = length(gl_PointCoord - .5)*2.;
  float a = 1. - smoothstep(mix(.55, .0, vSoft), 1., d);
  if (a < .01) discard;
  float l = max(vCol.r, max(vCol.g, vCol.b));
  gl_FragColor = vec4(vCol*a, min(1., a*l)*.62);
}`
