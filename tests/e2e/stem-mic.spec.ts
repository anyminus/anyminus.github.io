import {test,expect} from '@playwright/test';
import {microphone,pose} from '../../src/interface-templates/default/chromeMic.mjs';

test('stem mic rotates one turn and fits inside its viewport',()=>{
 const {vertices,indices}=microphone();
 expect(indices.length/3).toBeLessThan(2500);
 expect(vertices.every(Number.isFinite)).toBe(true);
 expect(Math.max(...indices)).toBeLessThan(vertices.length/10);
 for(const level of [0,.25,.5,.75,1]){
  expect(pose(level,1).turn*180/Math.PI).toBeCloseTo(360*level);
 }
 // Include perspective and the full vertical float envelope.
 let width=0,height=0;
 for(let i=0;i<vertices.length;i+=10){
  const x=vertices[i];
  let y=vertices[i+1],z=vertices[i+2];
  if(vertices[i+9]===3||vertices[i+9]===4){
   const offset=y-108;
   y=108+offset*Math.cos(.21)+z*Math.sin(.21);
   z=z*Math.cos(.21)-offset*Math.sin(.21);
  }
  for(let degree=0;degree<360;degree++){
   const yaw=-.62-degree*Math.PI/180;
   const lateral=x*Math.cos(yaw)-z*Math.sin(yaw);
   const depth=x*Math.sin(yaw)+z*Math.cos(yaw);
   const up=y*Math.cos(.058)-depth*Math.sin(.058);
   const w=1-(depth*Math.cos(.058)+y*Math.sin(.058))/2100;
   width=Math.max(width,Math.abs(lateral/w));
   height=Math.max(height,Math.abs(up/w)+4);
  }
 }
 expect(width).toBeLessThan(153);
 expect(height).toBeLessThan(340.5);
});

test('both pivots meet the yoke and shell on the same axis',()=>{
 const {vertices}=microphone();
 const sides=new Set<number>();
 for(let i=0;i<vertices.length;i+=10){
  if(vertices[i+9]!==1)continue;
  const x=vertices[i]-vertices[i+7];
  sides.add(x);
  expect(vertices[i+1]+vertices[i+6]).toBeCloseTo(108,3);
  expect(vertices[i+2]).toBeCloseTo(vertices[i+8],3);
 }
 expect(sides.has(-125)&&sides.has(125)).toBe(true);
});

test('front and rear mirror about the stem, both sides share its axis',()=>{
 const {vertices}=microphone();
 const points=new Set<string>();
 const key=(x:number,y:number,z:number,part:number)=>[x,y,z,part].map(v=>Math.round(v*1000)).join(',');
 for(let i=0;i<vertices.length;i+=10)
  points.add(key(vertices[i],vertices[i+1],vertices[i+2],vertices[i+9]));
 let missing=0;
 for(let i=0;i<vertices.length;i+=10){
  const x=vertices[i],y=vertices[i+1],z=vertices[i+2],part=vertices[i+9];
  if(!points.has(key(-x,y,z,part)))missing++;
  if(!points.has(key(x,y,-z,part)))missing++;
 }
 expect(missing).toBe(0);
 for(const time of [0,1,2,3])expect(pose(.5,time).roll).toBe(0);
});

test('grille backing sits below the outer shell on every axis',()=>{
 const {vertices}=microphone();
 for(let axis=0;axis<3;axis++){
  let shell=0,mesh=0;
  for(let i=0;i<vertices.length;i+=10){
   const distance=Math.abs(vertices[i+axis]-(axis===1?130:0));
   if(vertices[i+9]===3)shell=Math.max(shell,distance);
   if(vertices[i+9]===4)mesh=Math.max(mesh,distance);
  }
  expect(mesh>0&&shell-mesh>=6).toBe(true);
 }
});
