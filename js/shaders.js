/* Sular: the shaders. All light on solid things was traced offline and is only mixed here. */
export const MAX_MATS = 48;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;`;

/* AgX tone curve (after Troy Sobotka, polynomial fit by Benjamin Wrensch) with a little more punch */
const TONE = `
vec3 tone(vec3 c){
  const mat3 a=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
  const mat3 b=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  c=a*max(c,vec3(1e-6)); c=clamp((log2(c)+12.47393)/16.5,0.,1.); vec3 x2=c*c,x4=x2*x2;
  c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
  c=pow(max(c,vec3(0.)),vec3(uLook.x)); float l=dot(c,vec3(.2126,.7152,.0722)); c=l+(c-l)*uLook.y; return clamp(b*c,0.,1.);
}
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;

/* the street dissolves into haze away from the house, and so does the rock below it */
const HAZE = `
uniform vec4 uHaze,uFar,uVeil; uniform vec3 uHazeC; uniform vec2 uRes;
float veil(){ vec2 q=gl_FragCoord.xy/uRes; return max(max(smoothstep(.50,.26,q.x)*uVeil.x,smoothstep(.46,.69,q.x)*uVeil.y),smoothstep(.60-uVeil.w,.40-uVeil.w,q.y)*uVeil.z); }
vec3 haze(vec3 c,vec3 p,float d){
  float k=smoothstep(uHaze.x,uHaze.y,abs(p.x))*uHaze.z; k=max(k,smoothstep(uFar.x,uFar.y,-p.y)); k=max(k,(1.-exp(-max(0.,d-uFar.z)*uFar.w))); k=max(k,veil());
  return mix(c,uHazeC,clamp(k,0.,1.));
}`;

export const solidV = vl => `${HEAD}
${vl ? '#define VL' : ''}
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in vec4 aL;
#ifdef VL
layout(location=5) in vec4 aT; out vec3 vT; out vec4 vL;
#else
out vec2 vL;
#endif
uniform mat4 uVP,uM; uniform float uS,uT; uniform vec3 uPaint; uniform int uPaintId;
out vec3 vP,vN,vC; out vec2 vU; out float vG; flat out ivec2 vId;
void main(){
  int id=int(aP.w); vId=ivec2(id&63,id>>6); vec3 p=(uM*vec4(aP.xyz*uS,1.)).xyz; vN=mat3(uM)*aN.xyz; vU=aU/1024.; vC=pow(aC.rgb,vec3(2.2)); if(vId.x==uPaintId) vC=uPaint; vG=aN.w*25.4;
  if(aC.a>0.){ float w=aC.a; p+=w*vec3(.045,.03,.10)*vec3(sin(uT*1.9+p.x*3.+p.y*2.),sin(uT*2.3+p.z*3.+p.x),sin(uT*1.25+p.x*1.3)+.45*sin(uT*2.7+p.x*2.9+p.y)); }
  vL=
#ifdef VL
  aL; vT=aT.rgb*2.;
#else
  aL.xy;
#endif
  vP=p; gl_Position=uVP*vec4(p,1.);
}`;

export const solidF = (vl, fine) => `${HEAD}
${vl ? '#define VL' : ''}
${fine ? '#define FINE' : ''}
in vec3 vP,vN,vC; in vec2 vU; in float vG; flat in ivec2 vId;
#ifdef VL
in vec3 vT; in vec4 vL;
#else
in vec2 vL; uniform sampler2D uLM,uCM;
#endif
uniform sampler2DArray uA,uNm,uEnv; uniform vec4 uMat[${MAX_MATS}]; uniform vec4 uMat2[${MAX_MATS}]; uniform float uOn[16];
uniform vec3 uEye,cA,cB,cS,cL,dA,dB,uEnvW,uEnvK; uniform vec2 uLook; uniform float uT,uWater,uUnder; uniform vec3 uBox0[16],uBox1[16]; uniform vec4 uPick;
out vec4 o;
${TONE}${HAZE}
vec3 envAt(vec3 r,float lod,int room){ vec2 q=vec2(atan(r.x,-r.z)*.15915494+.5,acos(clamp(r.y,-1.,1.))*.31830989); vec3 c=vec3(0.);
  for(int i=0;i<3;i++) if(uEnvW[i]>.01){ vec3 e=textureLod(uEnv,vec3(q,float(room*3+i)),lod).rgb; c+=e*e*4.*uEnvW[i]*(i==2?uOn[room]*uEnvK.z+.06:uEnvK[i]); } return c; }
float caustic(vec2 q){ vec2 p=mod(q,6.2831853)-250.,i=p; float c=1.; for(int n=0;n<4;n++){ float t=uT*.5*(1.-3.5/float(n+1)); i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005))); } c=1.17-pow(c/4.,1.4); return min(pow(abs(c),8.),3.); }
void main(){
  int m=vId.x,room=vId.y; vec4 k=uMat[m],k2=uMat2[m]; vec3 N=normalize(vN),V=uEye-vP; float dist=length(V); V/=dist;
  vec3 tint=max(vC,0.),alb=texture(uA,vec3(vU,k.x)).rgb*tint; float ro=k.y,me=k.z; vec3 n=N;
  if(room==11) alb=mix(alb,vec3(dot(alb,vec3(.3333)))*vec3(.97,1.05,1.04),.16+.74*smoothstep(.15,-.5,vP.y+4.12)); /* wet limestone goes grey, so the water keeps its own colour */
#ifdef FINE
  if(k.w>0.){ vec4 q=texture(uNm,vec3(vU,k2.x)); vec3 t=vec3(q.rg*2.-1.,0.); t.xy*=k.w; t.z=sqrt(max(.05,1.-dot(t.xy,t.xy))); ro=mix(ro,q.b,k2.y);
    vec3 e1=dFdx(vP),e2=dFdy(vP); vec2 u1=dFdx(vU),u2=dFdy(vU); vec3 a=cross(e2,N),b=cross(N,e1),T=a*u1.x+b*u2.x,B=a*u1.y+b*u2.y; float s=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); n=normalize(T*s*t.x+B*s*t.y+N*t.z); }
#endif
#ifdef VL
  vec4 L=max(vL,0.); vec3 C=max(vT,0.);
#else
  vec4 L=texture(uLM,vL); vec3 C=texture(uCM,vL).rgb*2.;
#endif
  L=pow(L,vec4(2.2))*vec4(1.25,1.25,1.25,2.4); float on=uOn[room];
#ifdef FINE
  float ra=clamp(dot(n,dA)/max(dot(N,dA),.18),.25,1.7),rb=clamp(dot(n,dB)/max(dot(N,dB),.18),.25,1.7); vec3 li=cA*L.r*ra+cB*L.g*rb+cS*L.b*(.82+.18*n.y);
#else
  vec3 li=cA*L.r+cB*L.g+cS*L.b;
#endif
  vec3 lamp=(room==11?vec3(uWater):cL)*L.a*on;
  if(room==11){ float w=smoothstep(.9,-.4,vP.y+4.12); float ca=caustic(vP.xz*2.1+vP.y*.9); lamp*=1.+w*(ca*1.3-.25); }
  li=(li+lamp)*C; vec3 c=alb*(1.-me)*li;
  float nv=max(dot(n,V),0.),lm=dot(li,vec3(.333)); vec3 f0=mix(vec3(.04),alb,me),F=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);
  if(ro<.7){ vec3 r=reflect(-V,n),d=r;
    if(room>0&&room<14){ vec3 a=(uBox1[room]-vP)/r,b=(uBox0[room]-vP)/r,x=max(a,b); float t=min(min(x.x,x.y),x.z); vec3 h=vP+r*max(t,.0); d=normalize(h-(uBox0[room]+uBox1[room])*.5); }
    float oc=mix(smoothstep(0.,.35,lm/max(uFar.w*0.+dot(cS+cA*.5+cL*.2,vec3(.333)),1e-3)),1.,me*.6); c+=envAt(d,ro*6.5,room)*F*oc;
    if(ro<.5){ float a2=max(ro*ro,.02); a2*=a2; vec3 h=normalize(dA+V); float nh=max(dot(n,h),0.),q=nh*nh*(a2-1.)+1.; c+=cA*min(a2/(3.14*q*q),40.)*L.r*F*.5; h=normalize(dB+V); nh=max(dot(n,h),0.); q=nh*nh*(a2-1.)+1.; c+=cB*min(a2/(3.14*q*q),40.)*L.g*F*.5; } }
  c+=tint*max(vG,0.)*(room==13||room==12||room==9||room==10||room==11?uPick.x:on*uPick.y)*uPick.z;
  if(room==11&&vP.y<-4.12){ float d=(-4.12-vP.y)*1.1+.15; c=mix(c*exp(-d*vec3(.55,.10,.06)),vec3(.01,.10,.13)*uWater*.12,1.-exp(-d*.22)); }
  c=haze(tone(c),vP,dist); o=vec4(c+(grain(gl_FragCoord.xy)-.5)/255.,1.);
}`;

/* window panes, drinking glasses */
export const glassF = `${HEAD}
in vec3 vP,vN,vC; in vec2 vU; in float vG; flat in ivec2 vId; in vec4 vL; in vec3 vT;
uniform sampler2DArray uEnv; uniform vec3 uEye,uEnvW,uEnvK,uSkyT,uSkyH; uniform float uOn[16]; uniform vec2 uLook; out vec4 o;
${TONE}${HAZE}
void main(){ vec3 N=normalize(vN),V=uEye-vP; float d=length(V); V/=d; if(dot(N,V)<0.) N=-N; vec3 r=reflect(-V,N); float nv=dot(N,V),F=.05+.95*pow(1.-nv,5.); int room=vId.y; vec3 c;
  if(room>12||room==0){ float h=clamp(r.y*1.4+.12,0.,1.); c=mix(uSkyH,uSkyT,h)*.9; c*=.55+.45*smoothstep(.0,.25,r.y); F=F*1.5+.10; }
  else { vec2 q=vec2(atan(r.x,-r.z)*.15915494+.5,acos(clamp(r.y,-1.,1.))*.31830989); c=vec3(0.); for(int i=0;i<3;i++) if(uEnvW[i]>.01){ vec3 e=textureLod(uEnv,vec3(q,float(room*3+i)),1.).rgb; c+=e*e*4.*uEnvW[i]*(i==2?uOn[room]*uEnvK.z+.06:uEnvK[i]); } F*=1.2; }
  F=clamp(F,0.,.9); float k=(1.-clamp(smoothstep(uHaze.x,uHaze.y,abs(vP.x))*uHaze.z,0.,1.))*(1.-veil()); o=vec4(tone(c)*F*k,F*k); }`;

export const skyV = `${HEAD}
out vec2 vQ; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.; vQ=p; gl_Position=vec4(p,.99999,1.); }`;
export const skyF = `${HEAD}
in vec2 vQ; uniform mat4 uIV; uniform vec3 uSkyT,uSkyH,uSkyL,uSunC,dS,uHazeC; uniform float uT,uStars,uCloud; uniform vec2 uLook,uRes; uniform vec4 uVeil; out vec4 o;
${TONE}
float veil(){ vec2 q=gl_FragCoord.xy/uRes; return max(max(smoothstep(.50,.26,q.x)*uVeil.x,smoothstep(.46,.69,q.x)*uVeil.y),smoothstep(.60-uVeil.w,.40-uVeil.w,q.y)*uVeil.z); }
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){ vec4 q=uIV*vec4(vQ,1.,1.); vec3 d=normalize(q.xyz/q.w); float h=d.y; vec3 c=mix(uSkyH,uSkyT,pow(clamp(h*1.5,0.,1.),.62)); c=mix(c,uSkyL,smoothstep(.02,-.10,h)); float s=max(dot(d,dS),0.); c+=uSunC*(pow(s,8.)*.16+pow(s,60.)*.35);
  if(uCloud>.01&&h>.0){ vec2 p=d.xz/(h+.16)*1.1+vec2(uT*.004,0.); float f=fb(p*vec2(.9,1.6)),g=fb(p*2.7+4.); float a=smoothstep(.52,.80,f*.78+g*.26)*smoothstep(.0,.16,h)*uCloud; c=mix(c,mix(uSkyH*1.12+uSunC*.10,vec3(dot(uSkyH,vec3(.333)))*1.02,.35),a*.75); }
  if(uStars>.01&&h>.0){ vec2 p=vec2(atan(d.x,-d.z)*90.,h*150.); vec2 i=floor(p); float r=h2(i); if(r>.985){ vec2 f=fract(p)-.5-(vec2(h2(i+3.),h2(i+7.))-.5)*.6; c+=vec3(.9,.95,1.1)*smoothstep(.13,.0,length(f))*uStars*(r-.985)*66.*(.7+.3*sin(uT*2.+r*900.))*smoothstep(.0,.3,h); } }
  c=pow(max(c,0.),vec3(1./2.2)); c=mix(c,uHazeC,veil()); o=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.); }`;

export const waterV = `${HEAD}
layout(location=0) in vec4 aP; uniform mat4 uVP; uniform float uS; out vec3 vP; void main(){ vP=aP.xyz*uS; gl_Position=uVP*vec4(vP,1.); }`;
export const waterF = `${HEAD}
in vec3 vP; uniform sampler2D uRf; uniform vec2 uRes,uLook; uniform vec3 uEye; uniform float uT,uWater,uAmp; out vec4 o;
${TONE}
vec2 rip(vec2 p){ float t=uT; return vec2(sin(p.x*5.1+t*1.1+sin(p.y*3.3+t*.7))+.6*sin(p.x*9.7-p.y*6.1+t*1.7),cos(p.y*4.7-t*.9+sin(p.x*2.9-t*.6))+.6*cos(p.y*10.3+p.x*5.7-t*1.9)); }
void main(){ vec3 V=normalize(uEye-vP); vec2 r=rip(vP.xz)*.022; vec3 N=normalize(vec3(r.x,1.,r.y)); float nv=abs(dot(N,V)),F=.02+.98*pow(1.-nv,5.); vec2 q=gl_FragCoord.xy/uRes+r*vec2(1.,1.6)*.55; vec3 c=texture(uRf,clamp(q,.002,.998)).rgb; float g=pow(max(0.,1.-abs(r.x*16.+r.y*11.)),10.)*.10*uWater*.05; o=vec4(c*F+g,F); }`;

export const glowV = `${HEAD}
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aI; layout(location=2) in vec4 aJ; uniform mat4 uVP; uniform vec3 uR,uU,uEye; uniform float uOn[16],uT; uniform vec2 uGlow; uniform mat4 uML,uMR; out vec2 vQ; out vec3 vK;
void main(){ int room=int(aJ.x); vec3 p=aI.xyz; if(aJ.z<-.5) p=(uML*vec4(p,1.)).xyz; else if(aJ.z>.5) p=(uMR*vec4(p,1.)).xyz; float on=room>8?1.:uOn[room]; float fl=aJ.y>.5?1.+.16*sin(uT*9.+p.x*40.)+.10*sin(uT*23.+p.z*31.):1.; vec3 t=normalize(uEye-p); p+=t*.16; vQ=aQ; vK=(aJ.y>.5?vec3(1.,.55,.18):vec3(1.,.68,.34))*on*uGlow.x*fl; float s=aI.w*uGlow.y; gl_Position=on*uGlow.x<.004?vec4(2.,2.,2.,1.):uVP*vec4(p+(uR*aQ.x+uU*aQ.y)*s,1.); }`;
export const glowF = `${HEAD}
in vec2 vQ; in vec3 vK; uniform vec4 uVeil; uniform vec2 uRes; out vec4 o;
float veil(){ vec2 q=gl_FragCoord.xy/uRes; return max(max(smoothstep(.50,.26,q.x)*uVeil.x,smoothstep(.46,.69,q.x)*uVeil.y),smoothstep(.60-uVeil.w,.40-uVeil.w,q.y)*uVeil.z); }
void main(){ float r=length(vQ); float a=pow(max(0.,1.-r),2.6)*.55+pow(max(0.,1.-r*4.),2.)*.5; o=vec4(vK*a*(1.-veil()),0.); }`;

export const blitV = `${HEAD}
out vec2 vQ; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; vQ=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
/* sorts pictures into the layers of a texture; mode 3 is for colours, because a colour texture encodes again whatever is drawn into it */
export const packF = `${HEAD}
in vec2 vQ; uniform sampler2D uI; uniform vec4 uR0,uR1,uR2; uniform int uMode; out vec4 o;
void main(){ if(uMode==0) o=vec4(texture(uI,vQ).r); else if(uMode==1) o=vec4(texture(uI,uR0.xy+vQ*uR0.zw).r,texture(uI,uR1.xy+vQ*uR1.zw).r,texture(uI,uR2.xy+vQ*uR2.zw).r,1.); else { o=texture(uI,uR0.xy+vQ*uR0.zw); if(uMode==3) o.rgb=mix(o.rgb/12.92,pow((o.rgb+.055)/1.055,vec3(2.4)),step(vec3(.04045),o.rgb)); } }`;
