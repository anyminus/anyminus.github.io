import * as T from './three.module.min.js'
const {sin,cos,PI}=Math
export function jaw(geometry,lip){
 const g=geometry.clone(),pos=g.attributes.position,rest=pos.array.slice(),active=[]
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  if(y<lip+.01&&z>.025)active.push([i,T.MathUtils.smoothstep(lip-y,-.003,.009)*T.MathUtils.smoothstep(z,.025,.095)*(1-.55*T.MathUtils.smoothstep(Math.abs(x),.018,.06))])
 }
 return {g,move(amount){
  for(const [i,w] of active){pos.setY(i,rest[3*i+1]-.014*w*amount);pos.setZ(i,rest[3*i+2]-.002*w*amount)}
  pos.needsUpdate=true
 }}
}
export function animate(actors,t,fx){
 let phase=fx.beat*PI*2,energy=fx.active?1:.12
 actors.forEach(({q,p,wait,z,h,mouth,role,jawRig,arms,legs,lip},i)=>{
 let sing=role==='sing',dance=sing||role==='guitar'
 h.rotation.y=(sing?.18:.26)*sin(t*.93+i*4)
 h.rotation.x=.032*cos(t*2+i)+energy*.045*sin(phase+i*.21)
 h.rotation.z=.049*sin(t*.71+i)
 let amt=sing?fx.open*(i===0||fx.harmony?1:0):0
 if(jawRig){jawRig.move(amt);mouth.position.y=lip-.006*amt;mouth.scale.y=.0012+.006*amt}
 q.rotation.z=(dance?.045:.023)*sin((dance?phase/4:t*1.14)+i)
 q.rotation.x=.022*sin(t*1.7+i)
 for(let {joint,s} of arms){
  if(sing)joint.rotation.z=energy*(.32*sin(phase/4+i)+.17*amt)
  if(role==='guitar'&&s<0)joint.rotation.z=energy*.27*cos(phase)
  if(role==='drums'){
   let lift=.5-.5*cos(phase*.5+(s<0?PI:0))
   joint.rotation.x=.165-energy*.57*lift
  }
  if(wait)joint.rotation.x=.31*sin(9*sin(.34*t+i))
 }
 if(wait){
  let walk=t*.34+i,speed=cos(walk)
  p.position.z=z+4.2*sin(walk);p.rotation.y=PI*(.5-.5*Math.tanh(9*speed))
  for(let {joint,s} of legs)joint.rotation.x=.31*s*sin(23*sin(walk))*Math.tanh(8*speed)
  q.position.y=.91+.016*Math.abs(sin(23*sin(walk)))
 }
 })
}

// Shot changes fall on two-bar boundaries. Movement inside a shot stays continuous.
export function concert(beat){
 const n=((beat%64)+64)%64,shot=Math.floor(n/8),u=.5-.5*cos(PI*(n/8-shot))
 return [
 [0,1.67,10.55-1.6*u,0,2.14,-1,36],
 [-.48+.92*u,2.12,1.94-.3*u,0,2.07,-.19,29],
 [-3.88+1.6*u,2.17,1.55,-2.74,1.96,-1.58,35],
 [4.85-.92*u,2.36,1.68,3.8,1.89,-1.83,33],
 [1.32-.8*u,2.53,5.75,-.3,1.98,-.21,34],
 [.33-.66*u,2.2,1.18+.32*u,0,2.16,-.18,26],
 [2.78-1.25*u,2.64,-.77,1.52,1.65,-3.48,35],
 [-1.22+1.22*u,2.04-.37*u,6.6+3.95*u,0,2.14,-1,36]
 ][shot]
}
