export function collectionSharePhoto(canvas,photo,rtl){
   const width=canvas.width*parseFloat(photo.style.width)/100;
   const scale=Math.max(width/photo.naturalWidth,canvas.height/photo.naturalHeight);
   const w=photo.naturalWidth*scale,h=photo.naturalHeight*scale;
   const x=rtl?0:canvas.width-width;
   return {x,width,left:x+(width-w)/2,top:(canvas.height-h)/2,w,h};
}
