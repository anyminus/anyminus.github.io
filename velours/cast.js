import {jaw} from './motion.js'
// Adapted CC0 MakeHuman base mesh and macro targets, https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data
import A from './caucasian-female.js'
import B from './african-female.js'
import C from './caucasian-male.js'
import D from './asian-male.js'
import * as T from './three.module.min.js'
const {sin,cos,PI}=Math
export function cast({hall,group,actors,ball,rod,cyl,box,gold,white,black,glass,soft}){
let heads=new Map()
function form(p,mat,rows,n=48,fold=0){
let pts=[],ix=[]
rows.forEach(([y,w,d,z=0],j)=>{
 for(let i=0;i<n;i++){
 let a=i*2*PI/n,k=1+fold*(sin(a*14+y*2)+.32*sin(a*29-y*4))*(.2+.8*Math.abs(y))
 pts.push(w*sin(a)*k,y,d*cos(a)*k+z)
 let l=n*j+i,m=n*j+(i+1)%n
 if(j)ix.push(l-n,m-n,l,l,m-n,m)
 }})
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals()
let obj=new T.Mesh(g,mat);p.add(obj);return obj}
function thread(p,c,points,w,n=10){
let curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
let g=new T.TubeGeometry(curve,n,w,6,false)
if(n>=12){let attr=g.attributes.position
for(let i=0;i<=n;i++){let axis=curve.getPointAt(i/n),factor=1-.96*Math.pow(i/n,5)
for(let j=0;j<7;j++){let k=i*7+j,v=new T.Vector3().fromBufferAttribute(attr,k).sub(axis).multiplyScalar(factor).add(axis);attr.setXYZ(k,v.x,v.y,v.z)}}
g.computeVertexNormals()}
let o=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.43}));p.add(o);return o}
function face(parent,id,f,skin,hair,role){
let h=group(parent,0,.745,.021),star=role=='sing',data=f?(id%4==2?B:A):(id%3?C:D)
let eye=data.eye*.108
if(!heads.has(data)){
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(data.v.map(x=>x*.0000108),3));g.setIndex(data.f);g.computeVertexNormals()
 let cols=[],lip=data==B?-.069:data==C?-.064:-.059
 for(let i=0;i<data.v.length;i+=3){
 let [x,y,z]=data.v.slice(i,i+3).map(v=>v*.0000108)
 let a=Math.abs(x),col=new T.Color(0xffffff)
 if(z>.094&&((y-lip)**2/.000061+a*a/.00069)<1)col.set(f?0x952035:0xce8372)
 if(z>.08&&Math.abs(y-.004)<.007&&Math.abs(a-eye)<.016)col.multiplyScalar(.47)
 if(z>.077&&Math.abs(y-.019+.005*((a-eye)/.018)**2)<.003&&Math.abs(a-eye)<.021)col.set(0x301914)
 cols.push(...col.toArray())
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));heads.set(data,g)}
let mat=new T.MeshStandardMaterial({color:skin,vertexColors:true,roughness:.57})

let lip=data==B?-.069:data==C?-.064:-.059
let jawRig=star?jaw(heads.get(data),lip):null;h.add(new T.Mesh(jawRig?.g||heads.get(data),mat))
let mouth=ball(h,0x310810,0,lip,data==B?.135:data==D?.121:.126,.017,.002,.003)
for(let s of [-1,1]){
 ball(h,0xffeee0,s*eye,0,.0886,.013,.012,.013)
 ball(h,0x361c16,s*eye,0,.1008,.006,.006,.0016)
 ball(h,black,s*eye,0,.102,.0035,.0035,.001)
 ball(h,'#fff7dd',s*eye+.0016,.0017,.103,.00095)
 if(star){
thread(h,0x391b14,[[s*.012,.016,.111],[s*.026,.021,.111],[s*.041,.023,.106],[s*.055,.017,.095]],.0022)
thread(h,0x291716,[[s*.018,.001,.101],[s*.029,.005,.103],[s*.042,.003,.1],[s*.051,.006,.097]],.0012)}
if(f){ball(h,gold,s*.08,-.043,.017,.004,.013,.004);ball(h,'#ffe9b6',s*.08,-.055,.017,.003)}
}
let coiffure=new T.MeshStandardMaterial({color:hair,roughness:.38})
let cap=new T.SphereGeometry(1,36,26)
let attr=cap.attributes.position
for(let i=0;i<attr.count;i++){
 let x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),a=Math.atan2(x,z)
 let u=Math.acos(Math.max(-1,Math.min(1,y)))/PI,theta=u*(2.5-1.24*Math.pow(Math.max(0,cos(a)),2))
 let k=1+.016*sin(37*a+theta*4)
 attr.setXYZ(i,.099*k*sin(a)*sin(theta),.01+.123*k*cos(theta),-.003+.116*k*cos(a)*sin(theta))}
cap.computeVertexNormals();h.add(new T.Mesh(cap,coiffure))
if(f&&(id%3==2&&!star))ball(h,hair,0,.093,-.072,.066,.059,.065)
else if(f){
ball(h,hair,0,-.071,-.065,.104,.182,.065)
for(let s of [-1,1])for(let i=0;i<(star?22:5);i++){
 let t=i/(star?22:5),z=.066-t*.13,len=.235+.076*t+.05*sin(3*i)
 let pts=[[s*.008,.126,-.011],[s*.076,.087,z*.83],[s*(.093+.01*sin(i)),.008,z],[s*.098,-.067,z+.018],[s*(.094+.019*cos(i)),-.142,z+.026],[s*.13,-len*.8,z+.027],[s*(.112+.032*cos(i)),-len,z+.109]]
 thread(h,i%5?hair:0x492416,pts,star?.009:.019,star?27:12)
}}
return {h,mouth,lip,jawRig}
}
function limb(p,c,start,end,w1,w2){
let a=new T.Vector3(...start),b=new T.Vector3(...end),mid=a.clone().lerp(b,.5)
let obj=cyl(p,c,mid.x,mid.y,mid.z,w2,b.distanceTo(a),w1,16);obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
ball(p,c,...start,w1);ball(p,c,...end,w2)}
return function person(x,y,z,angle,c,f,role){
let id=actors.length,p=group(hall,x,y,z);p.rotation.y=angle
let sit=role=='guest'||role=='drums',mic=role=='sing',wait=role=='wait',lead=!id
let skin=[0xf1ba98,0xcf865e,0x8c4c33,0xe9a889,0xcb926f][id%5],hair=[0x1c0c09,0x422111,0x150909,0x211212,0x825027][id%5]
let q=group(p,0,sit?.51:.91,0),head=face(q,id,f,skin,hair,role)
let arms=[],legs=[]
actors.push({q,p,wait,z,role,arms,legs,...head})
function jointFor(parent,start,point,s,list){
 let pieces=parent.children.slice(start),joint=group(parent,...point)
 for(let obj of pieces)joint.attach(obj)
 list.push({joint,s})
}
let cloth=new T.MeshPhysicalMaterial({color:c,side:T.DoubleSide,roughness:mic?.32:.65,metalness:mic?.27:.03,sheen:.64,sheenColor:c})
if(f&&!sit){
 form(q,cloth,[[-.905,lead?.46:.275,lead?.61:.307,-.16],[-.87,.36,.33,-.073],[-.67,.208,.22,-.02],[-.43,.144,.139],[-.21,.161,.14],[-.09,.183,.143],[.02,.18,.138],[.14,.136,.105],[.2,.131,.099],[.23,.14,.103]],72,.082)
}else for(let s of [-1,1]){
 let legStart=p.children.length;let a=[s*.092,sit?.465:.46,sit?.397:.032],b=[s*.105,.078,a[2]-.022]
 limb(p,black,[s*.083,sit?.46:.88,0],a,.086,.061);limb(p,black,a,b,.065,.044)
 ball(p,0x100b0b,b[0],.053,b[2]+.048,.056,.052,.132);if(wait)jointFor(p,legStart,[s*.083,.88,0],s,legs)}
cyl(q,skin,0,.589,.006,.049,.18,.071)
if(f){
 form(q,matSkin(skin),[[.327,.146,.11],[.416,.165,.099],[.461,.191,.087],[.478,.177,.081],[.51,.114,.071],[.543,.06,.062]])
 form(q,cloth,[[-.04,.18,.138],[.067,.159,.119],[.183,.128,.103],[.255,.147,.115,.003],[.32,.16,.133,.013],[.365,.162,.125,.02],[.402,.159,.105,.017]],48,.024)
 for(let s of [-1,1])rod(q,c,[s*.124,.365,.095],[s*.133,.49,-.02],.012)
 if(mic)for(let k=0;k<7;k++){
let y=.21+k*.023
thread(q,c,[[-.134,y+.03,.062],[-.08,y+.01,.108+k*.004],[0,y,.113+k*.007],[.09,y+.034,.105+k*.003],[.135,y+.041,.06]],.004)}
if(mic)thread(q,gold,[[-.087,.515,.054],[0,.458,.101],[.087,.515,.054]],.002)
}else{
 form(q,cloth,[[-.096,.197,.143],[.14,.173,.129],[.32,.206,.15],[.457,.235,.12],[.497,.193,.103],[.53,.074,.07]])
 for(let s of [-1,1]){
 let lapel=box(q,wait?black:0x29272b,s*.064,.391,.132,.065,.252,.024);lapel.rotation.z=-s*.35
 ball(q,black,s*.028,.486,.118,.032,.02,.018)}
 for(let j=0;j<3;j++)ball(q,gold,0,.095+j*.055,.138,.007)}
for(let s of [-1,1]){
 let a=[s*(f?.16:.204),.447,0],b=[s*.236,.177,.078],e=[s*.217,-.047,.182],arm=f?skin:c
 if(sit){b=[s*.25,.19,.063];e=[s*.18,.36,.37]}
 if(mic&&s<0){b=[-.177,.203,.201];e=[-.039,.551,.257]}
 if(mic&&s>0){b=[.293,.204,.062];e=lead?[.545,.309,.139]:[.223,.232,.207]}
 if(wait&&s==1)e=[.42,.44,.37]
 if(role=='guitar')e=s==1?[.43,.385,.31]:[-.17,.12,.32]
 if(role==='drums'){b=[s*.235,.205,.117];e=[s*.238,.38,.42]}
 if(lead)arm=c
 limb(q,arm,a,b,f?.047:.068,f?.032:.049);let armStart=q.children.length;limb(q,arm,b,e,f?.036:.053,f?.022:.033)
 let hand=group(q,...e);hand.rotation.z=mic&&s<0?-.32:mic&&s>0?-1.31:sit?-.2:PI
 ball(hand,lead?c:skin,0,.034,0,.034,.054,.022)
 if(mic&&s<0){
for(let k=0;k<4;k++){
let u=k*.014+.006
thread(hand,lead?c:skin,[[-.016,u,.006],[.004,u,.029],[.03,u,.02],[.029,u,-.008]],.007)}
limb(hand,lead?c:skin,[-.018,.02,-.01],[.012,.052,-.026],.011,.008)
}else if(!soft||mic)for(let k=0;k<4;k++)limb(hand,lead?c:skin,[(k-1.5)*.014,.055,.003],[(k-1.5)*.014,.102-.006*Math.abs(k-1),mic&&s<0?-.029:.012],.008,.006)
 if(role=='drums')rod(q,white,e,[s*.346,.635,.929],.007)
 if(role==='drums'||(role==='guitar'&&s<0)||(mic&&s>0)||(wait&&s<0))jointFor(q,armStart,b,s,arms)
}
if(mic){rod(q,black,[-.065,.47,.328],[0,.666,.177],.017);ball(q,0x383036,0,.666,.177,.024);ball(q,gold,0,.646,.192,.017)}
if(wait){cyl(q,gold,.42,.52,.37,.267,.024);for(let i of [-1,1])glass(q,.42+i*.09,.54,.37)}
if(role=='guitar'){
ball(q,0x802208,-.19,.12,.245,.21,.206,.063);ball(q,0x87280a,.025,.185,.245,.15,.142,.06);rod(q,0x41200c,[0,.18,.25],[.79,.56,.25],.044);ball(q,black,-.12,.17,.31,.069,.069,.01)
for(let j=0;j<6;j++)rod(q,gold,[-.25,.06+j*.006,.313],[.78,.555+j*.006,.295],.001)}
}
function matSkin(c){return new T.MeshStandardMaterial({color:c,roughness:.63})}
}
