function createHalftoneRenderer(image){
 const w=image.naturalWidth,h=image.naturalHeight;
 const sample=document.createElement('canvas');sample.width=w;sample.height=h;
 const source=sample.getContext('2d',{willReadFrequently:true});source.drawImage(image,0,0);
 const pixels=source.getImageData(0,0,w,h).data;
 return function(canvas,spacing){
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#f8f2df';ctx.fillRect(0,0,w,h);ctx.fillStyle='#171715';
  const c=Math.SQRT1_2,extent=Math.ceil((w+h)/spacing);
  for(let row=-extent;row<=extent;row++)for(let col=-extent;col<=extent;col++){
   const x=(col-row)*c*spacing,y=(col+row)*c*spacing;
   if(x<0||y<0||x>=w||y>=h)continue;
   const i=(Math.floor(y)*w+Math.floor(x))*4;
   const luminance=(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722)/255;
   const ink=Math.max(0,Math.min(1,(.94-luminance)*1.35));
   ctx.beginPath();ctx.arc(x,y,spacing*.7*Math.sqrt(ink),0,Math.PI*2);ctx.fill();
  }
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(image,0,0);
 };
}
