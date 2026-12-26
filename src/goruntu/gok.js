// Gökyüzü: bulutsu küp haritası + yıldızlar + gezegen + gerçek ışın izlemeli Schwarzschild kara deliği.
// Işık yolu denklemi (r_s = 1):  d²x/dλ² = -(3/2) h² x / r⁵ ,  h = |x × v| (korunan açısal momentum)
import * as THREE from 'three';
import { Gecis } from './hat.js';
import { fbm, gurultu } from '../yardimci.js';

const GURULTU = `
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx)*2.-1.; }
float gn(vec3 p){ vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
            mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z); }
const mat3 R=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p,int n){ float a=.5,s=0.; for(int i=0;i<n;i++){ s+=a*gn(p); p=R*p*2.03+3.1; a*=.5; } return s; }
float sirt(vec3 p,int n){ float a=.5,s=0.; for(int i=0;i<n;i++){ s+=a*(1.-abs(gn(p))*2.2); p=R*p*2.07+1.7; a*=.5; } return s; }
`;

function gurultuDokusu(n = 256) { // döşenebilir 4 kanallı gürültü
  const d = new Uint8Array(n * n * 4), T = Math.PI * 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (x / n) * T, b = (y / n) * T, R1 = 0.9, i = (y * n + x) * 4;
    const cx = Math.cos(a) * R1, sx = Math.sin(a) * R1, cy = Math.cos(b) * R1, sy = Math.sin(b) * R1;
    // 4B simidi 3B'ye katlayarak döşeme
    const f = (k, s) => { let t = 0, am = 0.5, fr = k; for (let o = 0; o < 4; o++) { t += am * gurultu(cx * fr + s + sy * fr * 0.7, sx * fr + s * 2.1, cy * fr + sy * fr * 0.35 + s * 0.7); fr *= 2; am *= 0.5; } return t; };
    d[i] = 128 + f(1.6, 3.3) * 210; d[i + 1] = 128 + f(3.1, 17.1) * 210; d[i + 2] = 128 + f(6.2, 31.7) * 210; d[i + 3] = 128 + f(1.1, 47.9) * 210;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const v = (r, g, b) => new THREE.Vector3(r, g, b);
const renk = h => { const c = new THREE.Color(h); return v(c.r, c.g, c.b); };

export class Gok {
  constructor(r) {
    this.r = r;
    this.gur = gurultuDokusu();
    this.kup = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.kup2 = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.pmrem = new THREE.PMREMGenerator(r);
    this.pisir = new Gecis(GURULTU + `
      uniform int yuz; uniform vec3 c0,c1,c2,c3,tohum,eksen,delik; uniform float yogun,toz;
      void main(){
        vec2 p=v*2.-1.; vec3 d= yuz==0?vec3(1.,-p.y,-p.x):yuz==1?vec3(-1.,-p.y,p.x):yuz==2?vec3(p.x,1.,p.y):yuz==3?vec3(p.x,-1.,-p.y):yuz==4?vec3(p.x,-p.y,1.):vec3(-p.x,-p.y,-1.);
        d=normalize(d); vec3 s=d*1.55+tohum;
        vec3 q=vec3(fbm(s,4),fbm(s+5.2,4),fbm(s+9.7,4));
        vec3 q2=vec3(fbm(s*2.+q*2.2+1.7,4),fbm(s*2.+q*2.2+8.3,4),fbm(s*2.-q*2.+2.8,4));
        float ku=dot(d,eksen); float band=exp(-ku*ku*5.);
        float n=fbm(s*1.2+q*1.7+q2*.7,7);
        float ip=sirt(s*1.7+q*1.9+q2*1.1,7);
        float f=smoothstep(-.28,.62,n+band*.42*yogun-.12);
        float ince=pow(clamp(ip-.36,0.,1.),2.4)*3.2;
        float koyu=smoothstep(-.02,.42,fbm(s*2.3-q*2.6+q2*1.3+4.,7)+band*.10);
        vec3 c=c0;
        c+=c1*f*f*1.1*yogun;
        c+=c2*pow(f,3.2)*(.55+ince*1.6)*yogun;
        c+=c3*pow(f,5.)*ince*2.6*yogun;
        c+=c2*ince*f*.35*yogun;
        c*=1.-koyu*toz*(.35+f*.6);
        // uzak yıldız tozu
        float yz=pow(max(0.,gn(d*210.)),5.)*9.+pow(max(0.,gn(d*330.+7.)),6.)*14.; c+=yz*mix(vec3(.8,.9,1.2),c3+.2,.35)*(.10+f*.45)*(1.-koyu*toz*.8);
        // kara deliğin çevresi karanlık kalsın ki disk öne çıksın
        c*=mix(.16,1.,smoothstep(.06,.42,acos(clamp(dot(d,delik),-1.,1.))));
        o=vec4(max(c,0.),1.);
      }`, { yuz: { value: 0 }, c0: { value: v() }, c1: { value: v() }, c2: { value: v() }, c3: { value: v() }, tohum: { value: v() }, eksen: { value: v(0, 1, 0) }, delik: { value: v(0, 0, -1) }, yogun: { value: 1 }, toz: { value: 1 } });

    this.u = {
      uNeb: { value: null }, uGur: { value: this.gur }, uTers: { value: new THREE.Matrix4() }, uM: { value: new THREE.Matrix3() }, uBH: { value: v(0, 0.15, -1).normalize() },
      uD: { value: 60 }, uT: { value: 0 }, uAdim: { value: 80 }, uSicak: { value: renk('#ffe2b0') }, uSoguk: { value: renk('#ff6a1e') }, uDisk: { value: 1 }, uYildiz: { value: 1 },
      uGez: { value: new THREE.Vector4(0.6, 0.2, -1, 0) }, uGezTip: { value: 0 }, uGA: { value: v() }, uGB: { value: v() }, uGC: { value: v() }, uIsikYon: { value: v(-0.6, 0.5, 0.4).normalize() }, uParlak: { value: 1 }, uUzama: { value: 0 },
    };
    this.gecis = new Gecis(`
      precision highp samplerCube;
      uniform samplerCube uNeb; uniform sampler2D uGur; uniform mat4 uTers; uniform mat3 uM; uniform vec3 uBH,uSicak,uSoguk,uGA,uGB,uGC,uIsikYon; uniform vec4 uGez;
      uniform float uD,uT,uDisk,uYildiz,uParlak,uUzama; uniform int uAdim,uGezTip;
      float h1(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      vec3 yildiz(vec3 d){
        vec3 a=abs(d); vec2 q; float f; if(a.x>a.y&&a.x>a.z){q=d.yz/a.x;f=d.x>0.?1.:2.;}else if(a.y>a.z){q=d.xz/a.y;f=d.y>0.?3.:4.;}else{q=d.xy/a.z;f=d.z>0.?5.:6.;}
        vec3 c=vec3(0.);
        for(int k=0;k<3;k++){ float S=k==0?26.:k==1?64.:130.; vec2 g=q*S,i=floor(g); vec3 s=vec3(i,f*17.+float(k)*41.);
          float r=h1(s); vec2 m=vec2(h1(s+7.1),h1(s+13.7))*.7+.15; vec2 e=fract(g)-m; float d2=dot(e,e)/(S*S);
          float b=pow(r,k==0?9.:7.)*(k==0?7.:k==1?2.6:1.3); float t=h1(s+3.3);
          vec3 rk=mix(vec3(1.,.72,.5),vec3(.62,.78,1.25),t);
          float pir=.82+.18*sin(uT*(1.5+t*4.)+r*60.);
          c+=rk*b*pir*exp(-d2*(k==0?1.1e6:2.4e6)); if(k==0) c+=rk*b*.035*exp(-sqrt(d2)*260.); }
        return c*uYildiz; }
      vec3 arka(vec3 d){ return textureLod(uNeb,d,0.).rgb+yildiz(d); }
      vec4 disk(vec3 x,vec3 yon){ float r=length(x.xz); const float ic=2.7,dis=11.; if(r<ic||r>dis) return vec4(0.);
        float fi=atan(x.z,x.x),w=2.6/pow(r,1.5); float rr=(r-ic)/(dis-ic);
        // iki evreli kayma: farklı hızda dönen halkalar dokuyu sonsuza dek sarmasın
        float e1=fract(uT*.045),e2=fract(uT*.045+.5); float z1=(e1-.5)*22.,z2=(e2-.5)*22.;
        vec2 k1=vec2((fi+w*z1)*.4775,r*.23),k2=vec2((fi+w*z2)*.4775+.37,r*.23+.21);
        float g1=textureLod(uGur,k1*vec2(1.,1.),0.).x*.6+textureLod(uGur,k1*vec2(2.,4.2),0.).y*.4, g2=textureLod(uGur,k2,0.).x*.6+textureLod(uGur,k2*vec2(2.,4.2),0.).y*.4;
        float g=mix(g1,g2,abs(e1*2.-1.)); g=smoothstep(.26,.78,g);
        float cizgi=textureLod(uGur,vec2(r*.41,.37),0.).z; g*=.55+.9*cizgi;
        float be=sqrt(.5/(r-1.)); vec3 hizY=normalize(vec3(-x.z,0.,x.x))*be;
        float gam=1./sqrt(max(1.-be*be,.05)); float dop=sqrt(max(1.-1./r,.02))/(gam*(1.+dot(hizY,yon)));
        float sic=pow(ic/r,.72)*dop*1.22;
        vec3 c=mix(uSoguk*.9,uSicak,smoothstep(.30,.95,sic)); c=mix(c,vec3(.82,.92,1.2)*1.2,smoothstep(1.05,1.75,sic));
        float I=pow(sic,3.1)*pow(clamp(dop,.35,1.9),1.3)*(.35+1.5*g)*6.5;
        float a=smoothstep(0.,.05,rr)*smoothstep(1.,.35,rr)*(.35+.75*g);
        return vec4(c*I*uDisk,clamp(a,0.,1.)); }
      vec3 gezegen(vec3 d,vec3 c,inout float ort){
        vec3 g=normalize(uGez.xyz); float R=uGez.w; if(R<=0.) return c;
        // birim uzaklıkta merkez g, yarıçap R olan küre
        float b=dot(d,g),k=b*b-1.+R*R; vec3 L=uIsikYon;
        float yak=sqrt(max(0.,1.-b*b));
        if(b>0.){ float hal=exp(-max(0.,yak-R)/(R*.07)); vec3 en=normalize(d*b-g+1e-5); c+=uGC*hal*(.12+.9*pow(max(0.,dot(en,L)*.5+.5),3.))*step(R,yak); }
        if(k>0.&&b>0.){ float t=b-sqrt(k); vec3 n=(d*t-g)/R; vec3 e=vec3(.0,1.,.0); mat3 T=mat3(.94,.342,0.,-.342,.94,0.,0.,0.,1.); vec3 m=T*n;
          float lon=atan(m.z,m.x)/6.28318+uT*.0012,lat=asin(clamp(m.y,-1.,1.))/3.14159; vec3 y;
          if(uGezTip==1){ float w=texture(uGur,vec2(lon*3.,lat*3.)).x-.5; float w2=texture(uGur,vec2(lon*7.+w*.2,lat*9.)).y-.5; float bn=texture(uGur,vec2(.21,lat*1.7+w*.05+w2*.014)).x; float b2=texture(uGur,vec2(.63,lat*5.+w*.09)).y; y=mix(uGA,uGB,smoothstep(.3,.72,bn))*(.62+.75*b2); }
          else { vec3 am=abs(m); am/=am.x+am.y+am.z; float w=texture(uGur,m.yz*.7).x*am.x+texture(uGur,m.xz*.7).x*am.y+texture(uGur,m.xy*.7).x*am.z; float w2=texture(uGur,m.yz*2.9+w).y*am.x+texture(uGur,m.xz*2.9+w).y*am.y+texture(uGur,m.xy*2.9+w).y*am.z;
            float yy=w*.65+w2*.42; y=mix(uGA,uGB,smoothstep(.42,.66,yy))*(.55+.8*w2);
            if(uGezTip==3){ float cat=1.-smoothstep(.0,.035,abs(yy-.535)); c=vec3(0.); y*=.5; y+=uGC*cat*5.; } }
          float nl=dot(n,L); float is=smoothstep(-.12,.95,nl); float kn=pow(1.-max(0.,dot(n,-d)),3.);
          c=y*is*1.7+uGC*kn*(.08+1.1*smoothstep(-.35,.7,nl)); ort=0.; }
        if(uGezTip==1){ vec3 nr=normalize(vec3(.30,.90,.32)); float dn=dot(d,nr); float t=dot(g,nr)/dn; if(t>0.){ vec3 x=d*t-g; float r=length(x)/R; float o2=1.; if(k>0.&&b>0.&&t>b-sqrt(k)) o2=0.;
            if(r>1.32&&r<2.35&&o2>.5){ float s=texture(uGur,vec2(r*.9,.5)).z*.65+texture(uGur,vec2(r*3.7,.2)).y*.5; float al=smoothstep(1.32,1.42,r)*smoothstep(2.35,2.2,r)*smoothstep(.34,.72,s)*(1.-.85*smoothstep(.03,.0,abs(r-1.95)));
              float go=1.; { float bb=dot(x/R,L); vec3 pp=x/R-L*bb; if(bb<0.&&dot(pp,pp)<1.) go=.08; }
              c=mix(c,mix(uGA,uGB,s)*1.5*go,al*.85); ort*=1.-al*.8; } } }
        return c; }
      void main(){
        vec4 w=uTers*vec4(v*2.-1.,1.,1.); vec3 d=normalize(w.xyz/w.w);
        // kara delik yerel çerçevesi: disk y=0 düzleminde
        vec3 yo=uM*d, po=uM*(-uBH)*uD; const float R0=14.; vec3 c;
        float b=dot(po,yo),k=b*b-dot(po,po)+R0*R0;
        // kürenin dışında kalan yol için zayıf alan bükülmesi: tam yol 2/b, parçalı yol (1/b)(x1-x0)/r
        vec3 en=po-yo*b; float be=max(length(en),.5); vec3 ic=-en/be; float xc=clamp(-b/uD,-1.,1.);
        if(b>=0.&&uD>R0) c=arka(d);
        else if(k<=0.) c=arka(normalize(d+(ic*min(.5,(xc+1.)/be))*uM));
        else {
          float X0=sqrt(k)/R0; vec3 p=po+yo*max(0.,-b-sqrt(k)),vv=yo; if(uD>R0) vv=normalize(yo+ic*max(0.,xc-X0)/be); vec3 hh=cross(p,vv); float h2=dot(hh,hh); vec3 bir=vec3(0.); float T=1.,par=0.,gec=0.; bool dustu=false;
          float s0=dot(p,p);
          p+=vv*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*.02;
          for(int i=0;i<140;i++){ if(i>=uAdim) break;
            float r2=dot(p,p),r=sqrt(r2); if(r<1.02){ dustu=true; break; } if(r>R0+.05&&dot(p,vv)>0.) break;
            float dt=clamp((r-.9)*(9.6/float(uAdim)+.03),.035,1.6);
            vv-=1.5*h2*p/(r2*r2*r)*dt; vec3 y=p+vv*dt;
            if(p.y*y.y<0.){ vec3 x=mix(p,y,p.y/(p.y-y.y)); vec4 e=disk(x,normalize(vv)); float g=gec<1.5?1.:gec<2.5?.35:0.; bir+=T*e.rgb*e.a*g; T*=1.-e.a*.9; gec+=1.; }
            par+=T*dt/(r2*r2)*.9; p=y; if(T<.02) break; }
          c=bir+uSoguk*par*.018*uDisk; if(!dustu&&T>.02){ float q=dot(p,vv); vec3 e2=p-vv*q; float b2=max(length(e2),.5); vv=normalize(vv-e2/b2*max(0.,1.-q/length(p))/b2); c+=T*arka(normalize(vv*uM)); } }
        float ort=1.; c=gezegen(d,c,ort);
        o=vec4(c*uParlak,1.);
      }`, this.u);

    this.hedef = null; this.olcek = 1;
    // sahnenin arkasına kopyalayan üçgen
    this.arka = new THREE.Mesh(this.gecis.mesh.geometry, new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { t: { value: null } },
      vertexShader: `in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }`,
      fragmentShader: `precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; void main(){ o=vec4(texture(t,v).rgb,1.); }`,
    }));
    this.arka.frustumCulled = false; this.arka.renderOrder = -1000;
    this.cevre = null;
  }

  boyut(w, h) {
    w = Math.max(2, Math.round(w * this.olcek)); h = Math.max(2, Math.round(h * this.olcek));
    if (this.hedef && this.hedef.width === w && this.hedef.height === h) return;
    this.hedef?.dispose();
    this.hedef = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.arka.material.uniforms.t.value = this.hedef.texture;
  }

  // s: sektör görünüm tanımı
  kur(s) {
    const u = this.pisir.u, r = this.r;
    [this.kup, this.kup2] = [this.kup2, this.kup];
    u.c0.value.copy(renk(s.c0)); u.c1.value.copy(renk(s.c1)); u.c2.value.copy(renk(s.c2)); u.c3.value.copy(renk(s.c3));
    u.tohum.value.set(...s.tohum); u.eksen.value.set(...s.eksen).normalize(); u.yogun.value = s.yogun; u.toz.value = s.toz;
    const bh = v(...s.delik).normalize(); u.delik.value.copy(bh);
    for (let i = 0; i < 6; i++) { u.yuz.value = i; if (i === 5) this.kup.texture.generateMipmaps = true; else this.kup.texture.generateMipmaps = false; this.pisir.ciz(r, this.kup, i); }
    r.setRenderTarget(null);
    this.u.uNeb.value = this.kup.texture;
    this.cevre?.dispose(); this.cevre = this.pmrem.fromCubemap(this.kup.texture);
    this.u.uSicak.value.copy(renk(s.diskS)); this.u.uSoguk.value.copy(renk(s.diskK)); this.u.uDisk.value = s.disk ?? 1;
    const g = s.gez; this.u.uGez.value.set(...(g ? [...v(...g.yon).normalize().toArray(), g.r] : [0, 1, 0, 0])); this.u.uGezTip.value = g ? g.tip : 0;
    if (g) { this.u.uGA.value.copy(renk(g.a)); this.u.uGB.value.copy(renk(g.b)); this.u.uGC.value.copy(renk(g.c)); }
    this.u.uIsikYon.value.set(...s.isikYon).normalize();
    this.konum(bh, s.uzak, s.egim ?? 0.16, s.yatis ?? -0.3);
    return this.cevre.texture;
  }

  konum(bh, uzak, egim, yatis) { // kara deliğin yönü, uzaklığı (r_s), disk eğimi ve yatışı
    this.bh = bh.clone(); this.uzak = uzak; this.egim = egim; this.yatis = yatis;
    const z = bh.clone().negate(), x = v(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
    const c = Math.cos(yatis), s = Math.sin(yatis);
    const X = x.clone().multiplyScalar(c).addScaledVector(y, s), Y = y.clone().multiplyScalar(c).addScaledVector(x, -s);
    const ce = Math.cos(egim), se = Math.sin(egim);
    const Y2 = Y.clone().multiplyScalar(ce).addScaledVector(z, se), Z2 = z.clone().multiplyScalar(ce).addScaledVector(Y, -se);
    this.u.uM.value.set(X.x, X.y, X.z, Y2.x, Y2.y, Y2.z, Z2.x, Z2.y, Z2.z);
    this.u.uBH.value.copy(bh); this.u.uD.value = uzak;
  }

  ciz(kamera, t) {
    const m = this.u.uTers.value; m.copy(kamera.matrixWorld).setPosition(0, 0, 0).multiply(kamera.projectionMatrixInverse);
    this.u.uT.value = t;
    this.gecis.ciz(this.r, this.hedef);
  }
}
export { renk };
