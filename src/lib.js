// Units: 1 unit = 0.01 cm. Coordinates are relative to the frame image's top-left.
export const FW=5576,FH=5807,BLEED=50 // 0.5 cm bleed => 17x12 becomes 18x13
export const MAX_DPI=600
export const SLOTS=[[3419,223,1200,1700],[1892,726,1200,1700],[3951,4060,1200,1700],[1386,2756,1700,1200],
[1892,4308,1700,1200],[3386,2502,1700,1200],[4974,980,1700,1200],[5474,2858,1200,1700]]
 .map(([x,y,w,h])=>({x:x-1242,y:y-74,w,h})).sort((a,b)=>a.y-b.y||a.x-b.x)
export const bleedOf=s=>({w:s.w+2*BLEED,h:s.h+2*BLEED})
export const rad=d=>d*Math.PI/180
export const norm=r=>((r%360)+360)%360
const cs=r=>[Math.abs(Math.cos(rad(r))),Math.abs(Math.sin(rad(r)))]
// scale (units per image pixel) so a rotated image just covers / fits a W x H box
export function cover(iw,ih,rot,W,H){const[c,s]=cs(rot);return Math.max((W*c+H*s)/iw,(W*s+H*c)/ih)}
export function contain(iw,ih,rot,W,H){const[c,s]=cs(rot);return Math.min(W/(iw*c+ih*s),H/(iw*s+ih*c))}
export const dpiOf=scale=>254/scale // 1 unit = 0.01cm, so px/cm = 100/scale
export const dpiLevel=d=>d<100?'bad':d<150?'low':d<200?'ok':'good'
export async function loadImage(blob){
 const url=URL.createObjectURL(blob),el=new Image();el.src=url;await el.decode()
 return{url,el,w:el.naturalWidth,h:el.naturalHeight,blob,name:blob.name||'image'}}
// Renders the 18x13 print image. Output resolution == effective DPI of the source
// (1 output px per source px) so nothing is upscaled; capped at MAX_DPI when shrunk.
export async function exportSlot(slot,{img,t},frameRot){
 const ppu=Math.min(1/t.scale,MAX_DPI/254),b=bleedOf(slot)
 const W=Math.max(1,Math.round(b.w*ppu)),H=Math.max(1,Math.round(b.h*ppu))
 const c=document.createElement('canvas');c.width=W;c.height=H
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high'
 g.translate(W/2+t.cx*ppu,H/2+t.cy*ppu);g.rotate(rad(t.rot));g.scale(t.scale*ppu,t.scale*ppu)
 g.drawImage(img.el,-img.w/2,-img.h/2)
 let out=c;const q=norm(frameRot)
 if(q){const o=document.createElement('canvas'),sw=q%180!==0;o.width=sw?H:W;o.height=sw?W:H
  const og=o.getContext('2d');og.translate(o.width/2,o.height/2);og.rotate(rad(q));og.drawImage(c,-W/2,-H/2);out=o}
 const blob=await new Promise(r=>out.toBlob(r,'image/png'))
 return{blob,w:out.width,h:out.height,dpi:ppu*254}}
export function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
