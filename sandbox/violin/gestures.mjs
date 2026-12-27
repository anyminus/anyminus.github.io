// Pan is in CSS pixels. Pinching changes the focal length, so the point
// between the fingers stays fixed even if it is far from the camera target.
export function bindGestures(canvas,camera){
 const touches=new Map();
 let anchor=null,lastTap,down;
 const pair=()=>{
   const [a,b]=touches.values();
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,len:Math.max(4,Math.hypot(a.x-b.x,a.y-b.y))};
 };
 const reset=()=>{anchor=touches.size===2?pair():null};
 const zoom=(from,to,ratio)=>{
   const r=canvas.getBoundingClientRect();
   const old=camera.zoom;
   camera.zoom=Math.min(5,Math.max(.45,old*ratio));
   const k=camera.zoom/old;
   const x=r.left+r.width/2,y=r.top+r.height/2;
   camera.dx=to.x-x-k*(from.x-x-camera.dx);
   camera.dy=to.y-y-k*(from.y-y-camera.dy);
   const limit=(v,size)=>Math.max(-size*camera.zoom*.62,Math.min(size*camera.zoom*.62,v));
   camera.dx=limit(camera.dx,r.width);
   camera.dy=limit(camera.dy,r.height);
   camera.change();
 };
 const pos=e=>({x:e.clientX,y:e.clientY});
 canvas.onpointerdown=e=>{
   if(e.button!==0||touches.size>=2)return;
   canvas.setPointerCapture(e.pointerId);
   touches.set(e.pointerId,pos(e));reset();
   down=touches.size===1&&e.pointerType==='touch'?{...pos(e),at:e.timeStamp}:null;
   if(anchor)lastTap=null;
 };
 canvas.onpointermove=e=>{
   const prev=touches.get(e.pointerId);
   if(!prev)return;
   const p=pos(e);
   touches.set(e.pointerId,p);
   if(down&&Math.hypot(p.x-down.x,p.y-down.y)>7)down=null;
   if(touches.size===2){
     const next=pair();zoom(anchor,next,next.len/anchor.len);anchor=next;
   }else camera.rotate((p.x-prev.x)*.008,(p.y-prev.y)*.008);
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(!touches.delete(e.pointerId))return;
   if(down&&e.type==='pointerup'&&e.timeStamp-down.at<260){
     if(lastTap&&down.at-lastTap.at<340&&Math.hypot(down.x-lastTap.x,down.y-lastTap.y)<25){
       camera.reset();lastTap=null;
     }else lastTap=down;
   }
   down=null;reset();
 };
 canvas.addEventListener('wheel',e=>{
   e.preventDefault();
   zoom(pos(e),pos(e),Math.exp(-e.deltaY*(e.deltaMode===1?.03:e.deltaMode===2?.6:.00125)));
 },{passive:false});
 canvas.ondblclick=()=>camera.reset();
}
