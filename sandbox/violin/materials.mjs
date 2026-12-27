// WebGL 2. All light, grain and reflections are evaluated in object space.
export const lightSpace=`
vec3 lightView(vec3 p){
 vec3 a=p-vec3(0.,60.,0.);
 return vec3((a.x+.69*a.z)/640.,(a.y+.33*a.z)/640.,-a.z/760.);
}`;
export const shadowVertex=`#version 300 es
layout(location=0) in vec3 p;
${lightSpace}
void main(){gl_Position=vec4(lightView(p),1.);}`;
export const shadowFragment=`#version 300 es
precision mediump float;
void main(){}`;
export const vertex=`#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec3 N;
layout(location=2) in vec3 C;
layout(location=3) in float material;
out vec3 P,n,c;
out float m;
uniform vec3 right,up,depth,target;
uniform vec2 scale,offset;
uniform float dist;
void main(){
 vec3 v=p-target;
 float z=dist+dot(v,depth);
 gl_Position=vec4(scale*vec2(dot(v,right),dot(v,up))+offset*z,1.0016*z-16.,z);
 P=p;n=N;c=C;m=material;
}`;
export const fragment=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 P,n,c;
in float m;
out vec4 frag;
uniform vec3 eye;
uniform sampler2DShadow shadowMap;
uniform float shadows, varnish;
${lightSpace}
float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
            mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float shadow(vec3 p, float width){
 if(shadows==0.)return 1.;
 vec3 q=lightView(p)*.5+.5;
 if(any(greaterThan(abs(q.xy-.5),vec2(.496))))return 1.;
 vec2 a=vec2(width,width*.5)/1280.,b=vec2(-a.y,a.x);
 return .25*(texture(shadowMap,vec3(q.xy+a,q.z))+texture(shadowMap,vec3(q.xy-a,q.z))+
             texture(shadowMap,vec3(q.xy+b,q.z))+texture(shadowMap,vec3(q.xy-b,q.z)));
}
// An oak stage under the instrument, with light from a tall studio window.
vec3 stage(vec3 V){
 vec2 p=mat2(.85,.527,-.527,.85)*P.xy;
 float row=floor(p.x/80.);
 vec2 size=vec2(80.,620.);
 vec2 pos=vec2(p.x,p.y+hash(vec2(row,22.))*620.);
 vec2 k=floor(pos/size),q=mod(pos,size);
 vec2 d=min(q,size-q);
 float a=hash(k),grain=noise(vec2(q.x*.72+sin(q.y*.027),q.y*.015)+k*3.);
 float seam=smoothstep(.0,1.6,min(d.x,d.y));
 float t=(.56+.36*a+.14*grain+.1*noise(pos*vec2(.12,.009)))*(.55+.45*seam);
 float bars=abs(mod(p.x+p.y*.28,365.)-182.);
 float sun=smoothstep(15.,49.,bars)*smoothstep(18.,55.,abs(mod(p.y-p.x*.28,590.)-295.));
 float light=1.-smoothstep(280.,840.,length((P.xy+vec2(125.,70.))*vec2(1.,1.3)));
 float shade=shadow(P+vec3(0.,0.,1.),1.65);
 vec3 wood=vec3(.37,.287,.247)*t*(.56+.98*sun)*(.48+.52*shade);
 vec3 reflection=vec3(.32,.39,.49)*pow(max(dot(V,normalize(vec3(-.72,.55,.26))),0.),13.);
 vec3 backdrop=mix(vec3(.092,.101,.137),vec3(.177,.146,.136),smoothstep(-.4,.7,V.y));
 return mix(backdrop+reflection*.28,wood+reflection*(.75+.25*sun),light);
}
float band(float x,float r,float s){return 1.-smoothstep(r,r+s,abs(x));}
void main(){
 vec3 V=normalize(eye-P);
 if(m>13.5){frag=vec4(stage(V),1.);return;}
 if(m>=10.99&&fract(m)>hash(floor(gl_FragCoord.xy)))discard;
 float kind=m>=11.99?6.:m>=10.99?3.:floor(m+.5);
 vec3 N=normalize(n);
 if(dot(N,V)<0.)N=-N;
 vec3 L=normalize(vec3(-.69,-.33,1.)),K=normalize(vec3(1.,.56,.51));
 float front=max(dot(N,L),0.),nv=clamp(dot(N,V),0.,1.);
 float vis=shadow(P+vec3(0.,0.,.38)+N*.43,.34);
 float gloss=.14,spec=60.,fres=.13;
 vec3 base=c;
 if(kind==1.||kind==2.||kind==8.){
   float u=P.x+.11*sin(P.y*.043)+.35*sin(P.y*.012);
   float ring=sin(3.58*u+.65*sin(u*.39)+.17*sin(u*1.2));
   float fine=1.-smoothstep(.31,1.82,fwidth(u));
   float grain=.033*ring-.066*pow(.5+.5*ring,6.)+.019*sin(10.7*u);
   float w=P.y-.115*abs(P.x)+2.*sin(.038*P.x)+.85*sin(.163*P.y);
   float stripe=sin(.465*w+1.9*V.y+1.3*V.x+.08*P.z);
   float flame=.085*stripe+.058*sin(.85*w+V.z)+.062*cos(.295*w+V.y*3.5);
   if(kind==1.){
     float d=length(vec2(P.x/108.,(P.y-15.)/189.));
     base*=1.+grain*fine;
     base*=mix(vec3(1.03,1.055,1.04),vec3(.86,.69,.46),smoothstep(.19,1.11,d));
     float ao=band(P.x,14.,12.)*smoothstep(34.,78.,P.y)+band(P.x,9.,18.)*smoothstep(24.,49.,-P.y);
     base*=1.-.19*ao-.25*band(abs(P.x)-15.,3.,7.)*band(P.y,1.,6.);
   }else if(kind==2.){
     base*=1.+flame+.15*grain*fine;
     if(P.z<0.&&P.z>-31.)base*=vec3(.95,.89,.91);
     if(P.z< -31.&&P.y<194.&&N.z>0.)base*=.43;
   }else base*=1.+.05*sin(2.5*P.z+.02*P.x);
   gloss=mix(.14,.65,varnish);spec=120.;fres=.34;
   base=mix(base*vec3(1.04,1.24,1.42),base,varnish);
 }else if(kind==3.){
   gloss=.94;spec=116.;fres=.32;
   base*=.77;
 }else if(kind==4.){
   base*=1.+.038*sin(P.x*4.2+.15*sin(P.y*.04));
   gloss=.54;spec=95.;fres=.19;
 }else if(kind==5.){gloss=.065;fres=.048;}
 else if(kind==6.){frag=vec4(c*(.81+.16*front)+vec3(.055,.09,.105),1.);return;}
 else if(kind==7.){base*=.95+.05*sin(P.y*8.);gloss=.09;}
 else if(kind==9.){base*=.87+.17*noise(P.xz*vec2(1.47,5.5));gloss=.06;}
 else if(kind==10.){base*=.83+.16*sin(23.*P.y);gloss=.88;spec=50.;}
 vec3 R=reflect(-V,N);
 vec3 col=base*(vec3(.39,.38,.395)+vec3(.717,.681,.62)*front*vis+vec3(.23,.245,.29)*max(0.,dot(N,K)));
 float key=pow(max(dot(R,L),0.),spec);
 float rim=pow(max(dot(R,K),0.),.43*spec);
 // Rectangular reflections reveal the curvature of the varnished arch.
 float panel=band(R.x+.43*R.y-.51,.095,.068)*band(R.y-.49,.27,.22)*smoothstep(.13,.49,R.z);
 float box=band(R.y-.20*R.x+.58,.052,.042)*band(R.x+.48,.28,.15)*smoothstep(.05,.21,R.z);
 col+=gloss*(vec3(.94,.97,1.)*(rim*.75+panel*.33)+vec3(1.,.91,.79)*(key*.74+box*.57)*vis);
 col+=fres*pow(1.-nv,3.5)*vec3(.84,.89,.99);
 if(kind==3.)col+=vec3(.15,.18,.21)*smoothstep(.01,.09,R.z);
 frag=vec4(col,1.);
}`;
