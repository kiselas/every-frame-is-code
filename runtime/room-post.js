// The finish of a small 3D room: a floor that mirrors, contact shade, glow, depth of field, film grain. For phone-shop.js or any scene in metres with a flat floor.
//   const finish = RoomPost(renderer, scene, floorMesh, W, H);  finish(camera, { t, ap, foc, ex, vig, gr, sat, ca, tint }) -> the canvas to draw
//   ap 0 is sharp everywhere; foc: the distance in metres that stays sharp. A mesh with userData.fx = 1 casts no contact shade.
(function(){
const T=THREE,VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
window.RoomPost=function(renderer,scene,floor,W,H){
  const rt=(w,h,o={})=>new T.WebGLRenderTarget(w|0,h|0,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o}),near={minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true};
  const c=rt(W,H,{depthBuffer:true,samples:4}),g=rt(W,H,near),ao=rt(W/2,H/2),ab=rt(W/2,H/2),b1=rt(W/4,H/4),b2=rt(W/4,H/4),mir=rt(W/2,H/2,{depthBuffer:true}),lin=rt(W,H);
  const M=(f,un)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,uniforms:Object.fromEntries(Object.entries(un).map(([k,value])=>[k,{value}]))});
  const px=new T.Vector2(1/W,1/H),q=new T.Mesh(new T.PlaneGeometry(2,2)),st=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);q.frustumCulled=false;st.add(q);const run=(m,to)=>{q.material=m;renderer.setRenderTarget(to);renderer.render(st,eye)};
  const gm=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'#include <common>\nvarying vec3 n;varying float d;void main(){vec4 p=vec4(position,1.);vec3 m=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;m=mat3(instanceMatrix)*m;\n#endif\np=modelViewMatrix*p;n=normalMatrix*m;d=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n;varying float d;void main(){gl_FragColor=vec4(normalize(n)*(gl_FrontFacing?1.:-1.),d);}',blending:T.NoBlending});
  const aoM=M(`varying vec2 u;uniform sampler2D g;uniform mat4 I;uniform float s0,R;vec3 at(vec2 q,float d){vec4 r=I*vec4(q*2.-1.,-1.,1.);vec3 v=r.xyz/r.w;return v*(d/-v.z);}
void main(){vec4 c=texture2D(g,u);if(c.w<=0.){gl_FragColor=vec4(1.);return;}vec3 p=at(u,c.w),n=c.xyz;vec2 q=mod(floor(gl_FragCoord.xy),4.);float tn=(q.x*4.+q.y+mod(q.x+q.y,2.)*7.)*.3927,s=0.;vec2 z=vec2(s0*${(H/W).toFixed(5)},s0)*R/c.w;for(int i=0;i<18;i++){float k=(float(i)+.5)/18.,a=tn+k*27.;vec2 o=u+vec2(cos(a),sin(a))*z*k;float d=texture2D(g,o).w;if(d<=0.)continue;vec3 v=at(o,d)-p;float l=length(v);s+=max(0.,dot(n,v)/(l+1e-4)-.1)*smoothstep(R*1.3,R*.2,l);}gl_FragColor=vec4(clamp(1.-s/18.*2.7,0.,1.));}`,{g:g.texture,I:null,s0:1,R:.24});
  const abM=M(`varying vec2 u;uniform sampler2D a,g;uniform vec2 p;void main(){float d=texture2D(g,u).w,s=0.,w=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 q=u+(vec2(float(x),float(y))-1.5)*p;float k=1./(1.+90.*abs(texture2D(g,q).w-d));s+=texture2D(a,q).x*k;w+=k;}gl_FragColor=vec4(s/w);}`,{a:ao.texture,g:g.texture,p:new T.Vector2(2/W,2/H)});
  const mix=M(`varying vec2 u;uniform sampler2D c,a,g;void main(){vec3 x=texture2D(c,u).rgb;float o=texture2D(a,u).x;x*=mix(vec3(.16,.11,.09),vec3(1.),o);gl_FragColor=vec4(x,texture2D(g,u).w);}`,{c:c.texture,a:ab.texture,g:g.texture});
  const br=M(`varying vec2 u;uniform sampler2D c;void main(){vec3 s=min(texture2D(c,u).rgb,vec3(6.));float m=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(1.5,3.4,m),1.);}`,{c:lin.texture});
  const bl=M(`varying vec2 u;uniform sampler2D c;uniform vec2 d;void main(){vec3 s=texture2D(c,u).rgb*.1964;s+=(texture2D(c,u+d*1.41).rgb+texture2D(c,u-d*1.41).rgb)*.2969;s+=(texture2D(c,u+d*3.29).rgb+texture2D(c,u-d*3.29).rgb)*.0945;s+=(texture2D(c,u+d*5.18).rgb+texture2D(c,u-d*5.18).rgb)*.0104;gl_FragColor=vec4(s,1.);}`,{c:null,d:new T.Vector2()});
  const fin=M(`varying vec2 u;uniform sampler2D c,b;uniform vec2 px;uniform float foc,ap,ex,vig,gr,t,sat,ca;uniform vec3 tint;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float coc(float d){return clamp(ap*abs(1./foc-1./max(d,.2)),0.,1.);}
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
vec3 enc(vec3 x){return mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));}
void main(){vec4 s=texture2D(c,u);vec3 x=s.rgb;float k=coc(s.a);
if(ap>0.){vec3 a=x;float w=1.;float j=h(gl_FragCoord.xy)*6.283;for(int i=0;i<40;i++){float r=sqrt((float(i)+.5)/40.),f=float(i)*2.39996+j;vec4 q=texture2D(c,u+vec2(cos(f),sin(f))*r*26.*px);float z=coc(q.a);if(q.a>s.a)z=min(z,k);float m=smoothstep(r-.12,r+.02,z);a+=min(q.rgb,vec3(8.))*m;w+=m;}x=a/w;}
if(ca>0.&&ap<=0.){vec2 o=(u-.5)*ca*px*3.;x.r=mix(x.r,texture2D(c,u+o).r,1.-k);x.b=mix(x.b,texture2D(c,u-o).b,1.-k);}
x+=texture2D(b,u).rgb*.26;x*=ex*tint;x=enc(aces(x*1.08));float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,sat);x=mix(x,x*x*(3.-2.*x),.24);x*=1.-vig*smoothstep(.32,.95,length((u-.5)*vec2(.92,1.)));x+=(h(gl_FragCoord.xy+t*61.)-.5)*gr;gl_FragColor=vec4(clamp(x,0.,1.),1.);}`,{c:lin.texture,b:b1.texture,px,foc:3,ap:0,ex:1,vig:.45,gr:.035,t:0,sat:1.06,ca:1,tint:new T.Vector3(1,1,1)});
  // the floor takes the mirror image, blurred more the further it is from the thing it shows
  const mt=new T.Matrix4();floor.material.onBeforeCompile=s=>{s.uniforms.mir={value:mir.texture};s.uniforms.mt={value:mt};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 mt;varying vec4 vM;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vM=mt*vec4(vW,1.);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D mir;varying vec4 vM;varying vec3 vW;float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}').replace('#include <opaque_fragment>','vec2 m=vM.xy/vM.w;vec3 rf=vec3(0.);float j=hh(gl_FragCoord.xy)*6.283;for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.),f=float(i)*2.39996+j;rf+=min(texture2D(mir,m+vec2(cos(f)*.55,sin(f)*1.5)*r*.0075).rgb,vec3(3.));}rf/=12.;float fr=.13+.62*pow(1.-clamp(dot(normalize(cameraPosition-vW),vec3(0.,1.,0.)),0.,1.),3.);outgoingLight=mix(outgoingLight,rf,fr);\n#include <opaque_fragment>')};
  const vc=new T.PerspectiveCamera();vc.matrixAutoUpdate=false;const flip=new T.Matrix4().makeScale(1,-1,1);
  return (cam,o)=>{
    renderer.toneMapping=T.NoToneMapping;renderer.shadowMap.autoUpdate=true;
    // mirrored camera: position and axes reflected in the floor, its own x turned so that triangles keep their winding
    cam.updateMatrixWorld();vc.projectionMatrix.copy(cam.projectionMatrix);const e=new T.Matrix4().multiplyMatrices(flip,cam.matrixWorld);e.multiply(new T.Matrix4().makeScale(1,-1,1));vc.matrixWorld.copy(e);vc.matrixWorldInverse.copy(e).invert();vc.projectionMatrix.elements[5]*=1;
    // y of the virtual view is turned over, so its clip y is turned back here
    const pj=cam.projectionMatrix.clone();pj.elements[9]*=-1;vc.projectionMatrix.copy(pj);vc.projectionMatrixInverse.copy(pj).invert();vc.matrixWorldAutoUpdate=false;
    mt.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(pj).multiply(vc.matrixWorldInverse);
    floor.visible=false;renderer.setRenderTarget(mir);renderer.clear();renderer.render(scene,vc);floor.visible=true;renderer.shadowMap.autoUpdate=false;
    renderer.setRenderTarget(c);renderer.clear();renderer.render(scene,cam);
    const hid=[];scene.traverse(x=>{if(x.visible&&(x.userData.fx||(x.material&&x.material.transparent))){x.visible=false;hid.push(x)}});const bg=scene.background;scene.background=null;scene.overrideMaterial=gm;renderer.setClearColor(0,0);renderer.setRenderTarget(g);renderer.clear();renderer.render(scene,cam);scene.overrideMaterial=null;scene.background=bg;hid.forEach(x=>x.visible=true);
    aoM.uniforms.I.value=cam.projectionMatrixInverse;aoM.uniforms.s0.value=cam.projectionMatrix.elements[5]*.5;run(aoM,ao);run(abM,ab);run(mix,lin);run(br,b1);for(const k of[1,2.6,5]){bl.uniforms.c.value=b1.texture;bl.uniforms.d.value.set(k*4/W,0);run(bl,b2);bl.uniforms.c.value=b2.texture;bl.uniforms.d.value.set(0,k*4/H);run(bl,b1)}
    for(const k in o)if(fin.uniforms[k])k==='tint'?fin.uniforms.tint.value.set(...o.tint):fin.uniforms[k].value=o[k];run(fin,null);return renderer.domElement}
}})();
