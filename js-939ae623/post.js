/* 画面后期：投影光、光束、光斑、柔光、景深、雾、调色。预览和导出走的是同一套，所以看到什么就导出什么 */
import * as T from 'three';

const tri = new T.BufferGeometry();
tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const VS = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
export const LAMPS = 8;
export const PATTERNS = ['none', 'window', 'blinds', 'leaves', 'stars', 'hearts', 'water', 'prism', 'spot'];

const DOWN = `uniform sampler2D t;uniform vec2 px;uniform float cut;varying vec2 v;
void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+px*vec2(1.,1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,-1.)).rgb;gl_FragColor=vec4(c/8.,1.);}`;
const UP = `uniform sampler2D t;uniform vec2 px;varying vec2 v;
void main(){vec3 c=vec3(0.);c+=texture2D(t,v+px*vec2(-2.,0.)).rgb+texture2D(t,v+px*vec2(2.,0.)).rgb+texture2D(t,v+px*vec2(0.,2.)).rgb+texture2D(t,v+px*vec2(0.,-2.)).rgb;c+=2.*(texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px*vec2(1.,1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,-1.)).rgb);gl_FragColor=vec4(c/12.,1.);}`;

const FINAL = `
precision highp float;
#define PI 3.14159265
uniform sampler2D tC,tD,tB;uniform mat4 iVP;uniform vec3 cam;uniform float time,aspect;uniform vec4 tile;uniform vec2 px;
uniform vec3 focus,Lu,Lv,Ld;                          // 投影光的坐标系
uniform int pk;uniform vec3 pc,pd;uniform vec4 pp;     // 图案 颜色 暗部颜色 (强弱,大小,柔和,角度)
uniform vec4 lp[${LAMPS}];uniform vec3 lc[${LAMPS}];   // 小灯
uniform vec4 sh;uniform vec3 shc;                      // 光束：强弱 起点x 起点y 密度
uniform vec4 bk;uniform vec3 bkc;                      // 光斑：强弱 大小 种子 -
uniform int tap;uniform float glow,dof,vig,warm,sat,con,bri,grain,flash;uniform vec4 hz;uniform vec3 hazeColor,fd; // fd.x 对焦距离
varying vec2 v;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 h22(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 wp(vec2 u,float d){vec4 p=iVP*vec4(u*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}

float pane(vec2 q,vec2 b,float s){vec2 d=abs(q)-b;return smoothstep(s,-s,d.x)*smoothstep(s,-s,d.y);}
float windowP(vec2 q,float s){ // 一排拱顶的格子窗
  float w=1.9;float id=floor(q.x/w+.5);q.x-=id*w;q.y+=.15;
  float arch=length(vec2(q.x,max(0.,q.y-.72)))-.62;float body=max(arch,-q.y-1.05);
  float m=smoothstep(s,-s,body);
  float bar=min(abs(q.x),abs(abs(q.x)-.40)+.012);float hb=abs(fract(q.y/.52+.12)-.5)*.52;hb=.26-hb;
  float k=min(abs(q.x),hb);return m*smoothstep(-.2*s,s,k-.028)*step(abs(id),1.5);}
float leaf(vec2 q,float s){ // 叶子：两段圆弧
  q.x=abs(q.x);return smoothstep(s,-s,length(q+vec2(.30,0.))-.50);}
float leaves(vec2 q,float s,float t){
  float sh=0.;q+=vec2(.05*sin(t*.7+q.y*1.3),.04*sin(t*.9+q.x*1.7));
  for(int L=0;L<3;L++){float f=float(L);float k=1.55+f*.75;vec2 g=q*k+vec2(f*3.7,f*1.9)+.05*sin(t*(.6+.2*f));vec2 i=floor(g);
    float den=smoothstep(.30,.62,n2(q*(.62+.15*f)+f*7.3+2.));
    for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 c=i+vec2(a,b),r=h22(c+f*17.);if(r.x>den*1.05)continue;vec2 d=g-c-.2-.6*h22(c+3.+f);d=rot(r.y*6.28+.12*sin(t*1.1+r.x*9.))*d;sh=max(sh,leaf(d*1.05,s*(1.2+f*1.1))*(1.-.18*f));}}
  float br=abs(q.x*.5+q.y-.3+.18*sin(q.x*1.7));sh=max(sh,smoothstep(.05+s,.02,br)*.85);
  return 1.-sh;}
float star5(vec2 p,float r){const vec2 k1=vec2(.809017,-.587785),k2=vec2(-k1.x,k1.y);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=.45*vec2(-k1.y,k1.x)-vec2(0,1);float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
float heart(vec2 p,float r){p/=r;p.y+=.55;p.x=abs(p.x);if(p.y+p.x>1.)return (length(p-vec2(.25,.75))-.35355)*r;return sqrt(min(dot(p-vec2(0,1),p-vec2(0,1)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y)*r;}
float cells(vec2 q,float s,int kind,float t){vec2 g=q*1.5;g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),d=fract(g)-.5,r=h22(i);d-=(r-.5)*.35;d=rot((r.x-.5)*1.1+.1*sin(t*.5+r.y*6.))*d;float R=.24+.13*r.y;float e=kind==4?star5(d,R):heart(d,R*1.5);return smoothstep(s*1.4,-s*1.4,e);}
float water(vec2 q,float t){vec2 p=q*2.2;vec2 i=p;float c=0.;t=t*.5+23.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)/.02),p.y/(cos(i.y+k)/.02)));}c=1.17-pow(c/4.,1.4)*1.;return clamp(pow(abs(c),9.),0.,1.);}

vec3 pattern(vec2 q,out float lit){ // 返回光的颜色，lit 是有光的程度
  float s=.012+.16*pp.z*pp.z;q=rot(pp.w)*q/pp.y;float t=time;vec3 c=pc;
  if(pk==1)lit=windowP(q,s*.6);
  else if(pk==2){float b=abs(fract(q.y/.17)-.5)*.17;lit=smoothstep(-s*.35,s*.35,b-.036)*smoothstep(1.55+s,1.55-s,abs(q.x-.1))*smoothstep(s,-s,abs(abs(q.x-.1)-.55)*-1.+.02);}
  else if(pk==3)lit=leaves(q,.02+s*.9,t);
  else if(pk==4||pk==5)lit=cells(q,s*.7,pk,t);
  else if(pk==6)lit=water(q,t);
  else if(pk==7){float x=q.x+.12*q.y;float id=floor(x/1.15+.5);float u=x-id*1.15;float w=.30+.10*h1(id+4.);float e=smoothstep(w,w-.10-s,abs(u));lit=e*(.65+.35*n1(q.y*2.+id*5.));c=mix(vec3(1.),hue(.92-(u/w*.5+.5)*.80),.78)*mix(vec3(1.),pc,.25);}
  else if(pk==8)lit=smoothstep(1.02+s,.92-s*2.,length(q));
  else lit=1.;
  return c;}

vec3 bokeh(vec2 u){vec3 c=vec3(0.);vec2 q=vec2((u.x-.5)*aspect,u.y-.5);float edge=smoothstep(.16,.62,length(q*vec2(.85,1.)));
  for(int L=0;L<3;L++){float f=float(L),k=(3.2+f*2.3)/bk.y;vec2 g=q*k+vec2(f*5.1+bk.z,f*2.7-time*.035*(1.+f*.5));vec2 i=floor(g);
    for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 n=i+vec2(a,b),r=h22(n+f*31.);if(r.x>.42)continue;vec2 w=h22(n+9.+f);vec2 d=g-n-.15-.7*w;float R=.20+.26*h2(n+2.);float l=length(d);
      float disc=smoothstep(R,R-.05,l)*(.42+.58*smoothstep(R*.55,R*.96,l));float tw=.45+.55*sin(time*(.5+r.y)+w.x*6.3);
      vec3 col=mix(bkc,mix(bkc,hue(w.y),.55),.55*r.y);c+=col*disc*tw*(.55-.10*f);}}
  return c*mix(.18,1.,edge);}

vec3 gather(vec2 uv,float z,float R){ // 光圈形状的景深，前景保持清楚
  vec3 acc=texture2D(tC,uv).rgb;float w=1.;float a=h2(gl_FragCoord.xy)*6.28;
  for(int i=1;i<40;i++){if(i>=tap)break;float f=float(i);float r=sqrt(f/float(tap));a+=2.39996;vec2 o=vec2(cos(a),sin(a))*r*R;o.x/=aspect;vec2 p=uv+o/tile.zw;
    float d=texture2D(tD,p).r;float z2=length(wp((p*tile.zw)+tile.xy,d)-cam);float c2=dof*clamp((z2-fd.x-.5)/(z2+.01)*1.6,0.,1.)*.030;
    float k=z2>z-.4?1.:smoothstep(r*R*.6,r*R,c2);vec3 s=texture2D(tC,p).rgb;k*=1.+2.*smoothstep(.82,1.,max(s.r,max(s.g,s.b)));acc+=s*k;w+=k;}
  return acc/w;}

void main(){
  vec2 uv=v;vec2 fu=v*tile.zw+tile.xy;                // fu：整张画面里的位置（大图分块导出时用）
  float d=texture2D(tD,uv).r;vec3 P=wp(fu,d);float z=length(P-cam);vec3 c=texture2D(tC,uv).rgb;
  if(dof>.001){float R=dof*clamp((z-fd.x-.5)/(z+.01)*1.6,0.,1.)*.030;if(R>.0012)c=gather(uv,z,R);}
  float near=1.-smoothstep(7.,15.,length(P-focus));
  if(pk>0&&near>.001){
    vec3 r=P-focus;float lit;vec3 pcx=pattern(vec2(dot(r,Lu),dot(r,Lv)),lit);
    vec2 o=px*3.;vec3 A=wp(fu+vec2(o.x,0.)*tile.zw,texture2D(tD,uv+vec2(o.x,0.)).r),B=wp(fu-vec2(o.x,0.)*tile.zw,texture2D(tD,uv-vec2(o.x,0.)).r),C=wp(fu+vec2(0.,o.y)*tile.zw,texture2D(tD,uv+vec2(0.,o.y)).r),E=wp(fu-vec2(0.,o.y)*tile.zw,texture2D(tD,uv-vec2(0.,o.y)).r);
    vec3 N=normalize(cross(A-B,C-E));float nl=smoothstep(-.75,.05,dot(N,Ld));lit*=mix(.62,1.,nl);
    vec3 dark=c*mix(vec3(1.),pd,pp.x*.92);vec3 hi=pk==7?mix(c,1.-(1.-c*.80)*(1.-pcx*.52),pp.x):mix(c,c*pcx*1.06,.55*pp.x)+pcx*(.030+.05*c)*pp.x;
    c=mix(c,mix(dark,hi,lit),near);}
  for(int i=0;i<${LAMPS};i++){float R=lp[i].w;if(R<=0.)continue;float q=length(P-lp[i].xyz)/R;if(q<1.){float f=(1.-q)*(1.-q);c=1.-(1.-min(c,1.))*(1.-min(lc[i]*f*(.12+c*.62),.96));}}
  if(hz.x>.001){float f=hz.x*(1.-exp(-max(0.,z-fd.x*.6)*hz.y))*mix(1.,smoothstep(3.6,-.6,P.y),.55);c=mix(c,hazeColor,f);}
  vec3 b=texture2D(tB,fu).rgb;
  if(glow>.001){vec3 s=max(b-.10,0.);c=mix(c,1.-(1.-c)*(1.-s*s*.95),glow*.72);}
  if(sh.x>.001){vec2 o=vec2(sh.y,sh.z),q=vec2((fu.x-o.x)*aspect,fu.y-o.y);float a=atan(q.x,-q.y),l=length(q);
    float r=n1(a*sh.w*7.+time*.06)*.62+n1(a*sh.w*19.-time*.10+7.)*.38;r=smoothstep(.40,.86,r);
    float fall=smoothstep(2.1,.15,l)*smoothstep(1.35,.5,abs(a));float occ=mix(.34,1.,smoothstep(fd.x-.7,fd.x+1.2,z));
    vec3 s=shc*r*fall*occ*sh.x*.62;c=1.-(1.-min(c,1.))*(1.-min(s,.95));}
  if(bk.x>.001){vec3 s=bokeh(fu)*bk.x;c=1.-(1.-min(c,1.))*(1.-min(s*.62,.95));}
  // 调色（影片的观感：先亮度，再对比，再饱和）
  c*=vec3(1.+.10*warm,1.+.015*warm,1.-.11*warm);
  c*=.94*bri;c=(c-.5)*1.13*con+.5;float g=dot(c,vec3(.213,.715,.072));c=mix(vec3(g),c,1.16*sat);
  vec2 e=fu-.5;float vg=dot(e*vec2(1.,.92),e*vec2(1.,.92))*2.;c*=1.-vig*smoothstep(.18,1.05,vg)*.85;
  c+=(h2(gl_FragCoord.xy+fract(time)*61.)-.5)*(.006+grain*.09);c=mix(c,vec3(1.),flash);
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;

const target = (w, h, o) => new T.WebGLRenderTarget(w, h, { type: T.UnsignedByteType, depthBuffer: false, generateMipmaps: false, ...o });
const mat = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
const U = v => ({ value: v });

export class Post {
  constructor(renderer, samples = 4) {
    this.r = renderer; this.samples = samples;
    this.scene = new T.Scene(); this.quad = new T.Mesh(tri); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.cam = new T.Camera();
    this.down = mat(DOWN, { t: U(null), px: U(new T.Vector2()), cut: U(0) });
    this.up = mat(UP, { t: U(null), px: U(new T.Vector2()) });
    const V3 = () => U(new T.Vector3()), C = () => U(new T.Color(1, 1, 1));
    this.u = {
      tC: U(null), tD: U(null), tB: U(null), iVP: U(new T.Matrix4()), cam: V3(), time: U(0), aspect: U(1), tile: U(new T.Vector4(0, 0, 1, 1)), px: U(new T.Vector2()),
      focus: V3(), Lu: V3(), Lv: V3(), Ld: V3(), pk: U(0), pc: C(), pd: C(), pp: U(new T.Vector4(0, 1, .4, 0)),
      lp: U(Array.from({ length: LAMPS }, () => new T.Vector4())), lc: U(Array.from({ length: LAMPS }, () => new T.Color(0))),
      sh: U(new T.Vector4(0, .2, 1.2, 1)), shc: C(), bk: U(new T.Vector4(0, 1, 0, 0)), bkc: C(),
      tap: U(40), glow: U(0), dof: U(0), vig: U(0), warm: U(0), sat: U(1), con: U(1), bri: U(1), grain: U(0), flash: U(0), hz: U(new T.Vector4()), hazeColor: C(), fd: V3()
    };
    this.final = mat(FINAL, this.u);
    this.chain = [];
  }
  size(w, h) {
    if (this.w === w && this.h === h && this.ms === this.samples) return;
    this.w = w; this.h = h; this.ms = this.samples; this.main?.dispose(); this.main?.depthTexture?.dispose();
    this.main = target(w, h, { samples: this.samples, depthBuffer: true, colorSpace: T.SRGBColorSpace, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
    this.main.texture.internalFormat = 'RGBA8'; this.main.isXRRenderTarget = true; // 让材质直接写入 sRGB，和影片的画法一致
  }
  blurSize(w, h) {
    if (this.bw === w && this.bh === h) return;
    this.bw = w; this.bh = h; for (const t of this.chain) t.dispose(); this.chain = [];
    for (let i = 0; i < 5; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.chain.push(target(w, h)); }
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  scenePass(scene, camera) { this.r.setRenderTarget(this.main); this.r.clear(); this.r.render(scene, camera); }
  blur() {
    let src = this.main.texture, w = this.w, h = this.h;
    for (const t of this.chain) { this.down.uniforms.t.value = src; this.down.uniforms.px.value.set(1 / w, 1 / h); this.pass(this.down, t); src = t.texture; w = t.width; h = t.height; }
    for (let i = this.chain.length - 2; i >= 0; i--) { const s = this.chain[i + 1], t = this.chain[i]; this.up.uniforms.t.value = s.texture; this.up.uniforms.px.value.set(.5 / s.width, .5 / s.height); this.pass(this.up, t); }
    this.u.tB.value = this.chain[0].texture;
  }
  /* tile：这一块在整张画面里的位置和大小 */
  finish(camera, aspect, tile = [0, 0, 1, 1], to = null) {
    const u = this.u;
    u.tC.value = this.main.texture; u.tD.value = this.main.depthTexture; u.aspect.value = aspect; u.tile.value.set(...tile); u.px.value.set(1 / this.w, 1 / this.h);
    this.pass(this.final, to);
  }
}
