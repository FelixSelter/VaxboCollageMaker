import {useState,useRef,useEffect,useCallback} from 'react'
import JSZip from 'jszip'
import {RotateCcw,RotateCw,Save,FolderOpen,Download,Maximize,X,Upload,Trash2,Lock,Plus,Minus,TriangleAlert} from 'lucide-react'
import frameUrl from './frame.png'
import {SLOTS,FW,FH,BLEED,bleedOf,rad,norm,cover,contain,dpiOf,dpiLevel,loadImage,exportSlot,download} from './lib'

const empty=()=>SLOTS.map(()=>({img:null,t:null}))
const sig=(sl,bg,rot)=>JSON.stringify([bg,rot,sl.map(s=>s.img?[s.img.name,s.img.w,s.img.h,s.t]:null)])
const GH_URL='https://github.com/FelixSelter/' // placeholder, replace with the real repo URL
const GhIcon=()=><svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
const SW=['#c9c3b8','#ffffff','#e8e2d6','#9db4c0','#7a8b6f','#2b2b2b','#f4d35e','#d9a5a0']

export default function App(){
 const [slots,setSlots]=useState(empty),[sel,setSel]=useState(null),[bg,setBg]=useState(SW[0])
 const [rotation,setRotation]=useState(0),[view,setView]=useState({x:0,y:0,k:.1}),[anim,setAnim]=useState(false)
 const [size,setSize]=useState({w:800,h:600}),[notice,setNotice]=useState(null),[busy,setBusy]=useState(false)
 const [pal,setPal]=useState(false)
 const box=useRef(),fileIn=useRef(),projIn=useRef(),pts=useRef(new Map()),moved=useRef(0),downSlot=useRef(null)
 const live=useRef({});live.current={sel,slots,view,rotation,size,bg}
 const savedSig=useRef(sig(empty(),SW[0],0))
 useEffect(()=>{const h=e=>{const l=live.current;if(sig(l.slots,l.bg,l.rotation)!==savedSig.current){e.preventDefault();e.returnValue=''}}
  addEventListener('beforeunload',h);return()=>removeEventListener('beforeunload',h)},[])

 const fit=useCallback((s,rot,sz)=>{
  const odd=norm(rot)%180!==0
  let t={cx:FW/2,cy:FH/2,w:FW,h:FH}
  if(s!=null){const o=SLOTS[s],b=bleedOf(o);t={cx:o.x+o.w/2,cy:o.y+o.h/2,w:b.w,h:b.h}}
  const ew=odd?t.h:t.w,eh=odd?t.w:t.h,pad=s==null?30:60
  const k=Math.max(.01,Math.min((sz.w-pad)/ew,(sz.h-pad)/eh)),r=rad(rot),dx=t.cx-FW/2,dy=t.cy-FH/2
  return{k,x:-k*(dx*Math.cos(r)-dy*Math.sin(r)),y:-k*(dx*Math.sin(r)+dy*Math.cos(r))}},[])
 const refit=useCallback(()=>{const l=live.current;setAnim(true);setView(fit(l.sel,l.rotation,l.size));setTimeout(()=>setAnim(false),450)},[fit])
 useEffect(()=>{refit()},[sel,rotation,size,refit])
 useEffect(()=>{const ro=new ResizeObserver(([e])=>setSize({w:Math.round(e.contentRect.width),h:Math.round(e.contentRect.height)}));ro.observe(box.current);return()=>ro.disconnect()},[])
 useEffect(()=>{const h=e=>e.key==='Escape'&&setSel(null);addEventListener('keydown',h);return()=>removeEventListener('keydown',h)},[])

 // zoom about a point (relative to the canvas centre), optionally panning by (dx,dy)
 const zoom=useCallback((px,py,ratio,dx=0,dy=0)=>setView(v=>{
  const f=fit(null,live.current.rotation,live.current.size).k
  const k=Math.min(f*25,Math.max(f*.3,v.k*ratio)),r=k/v.k
  return{k,x:px+dx-r*(px-v.x),y:py+dy-r*(py-v.y)}}),[fit])
 const rel=e=>{const b=box.current.getBoundingClientRect();return{x:e.clientX-b.left-b.width/2,y:e.clientY-b.top-b.height/2}}
 useEffect(()=>{const el=box.current,h=e=>{e.preventDefault();setAnim(false);const p=rel(e);zoom(p.x,p.y,Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)))}
  el.addEventListener('wheel',h,{passive:false});return()=>el.removeEventListener('wheel',h)},[zoom])

 const patch=(i,p)=>setSlots(s=>s.map((o,j)=>j===i?{...o,t:{...o.t,...p}}:o))
 const down=e=>{box.current.setPointerCapture(e.pointerId);pts.current.set(e.pointerId,{...rel(e),b:e.button})
  if(pts.current.size===1){moved.current=0;const g=e.target.closest?.('[data-slot]');downSlot.current=g?+g.dataset.slot:null};setAnim(false)}
 const move=e=>{const o=pts.current.get(e.pointerId);if(!o)return
  const c=rel(e),old=[...pts.current.values()];pts.current.set(e.pointerId,{...c,b:o.b});const nw=[...pts.current.values()]
  if(nw.length===1){const dx=c.x-o.x,dy=c.y-o.y;moved.current+=Math.hypot(dx,dy)
   const{sel,slots,view,rotation}=live.current,pan=o.b!==0||e.shiftKey
   if(sel!=null&&slots[sel].img&&!pan){ // drag image; dividing by zoom => zoomed-in = finer movement
    const r=rad(rotation),k=view.k;patch(sel,{cx:slots[sel].t.cx+(dx*Math.cos(r)+dy*Math.sin(r))/k,cy:slots[sel].t.cy+(-dx*Math.sin(r)+dy*Math.cos(r))/k})}
   else setView(v=>({...v,x:v.x+dx,y:v.y+dy}))
  }else if(nw.length===2){moved.current+=99
   const m=a=>({x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}),d=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),m0=m(old),m1=m(nw)
   zoom(m0.x,m0.y,d(nw)/(d(old)||1),m1.x-m0.x,m1.y-m0.y)}}
 const up=e=>{const n=pts.current.size;pts.current.delete(e.pointerId)
  if(n===1&&moved.current<6&&downSlot.current!=null){const i=downSlot.current
   if(sel==null)setSel(i);else if(i===sel&&!slots[i].img)fileIn.current.click()}}

 const addFile=async(file,i)=>{if(!file||!file.type.startsWith('image/'))return
  try{const img=await loadImage(file),b=bleedOf(SLOTS[i])
   setSlots(s=>s.map((o,j)=>j===i?{img,t:{cx:0,cy:0,rot:0,scale:cover(img.w,img.h,0,b.w,b.h)}}:o))}
  catch{setNotice({warn:1,text:'That image could not be read by your browser.'})}}
 const save=async()=>{const z=new JSZip()
  const meta={format:'vaxboled',version:1,bg,rotation,slots:slots.map((s,i)=>{if(!s.img)return null
   const f=`images/slot-${i+1}.${(s.img.name.match(/\.(\w+)$/)||[,'img'])[1]}`;z.file(f,s.img.blob);return{file:f,name:s.img.name,type:s.img.blob.type,t:s.t}})}
  z.file('project.json',JSON.stringify(meta));savedSig.current=sig(slots,bg,rotation);download(await z.generateAsync({type:'blob',compression:'STORE'}),'collage.vaxboled')}
 const open=async file=>{if(!file)return
  try{const z=await JSZip.loadAsync(file),m=JSON.parse(await z.file('project.json').async('string'));if(m.format!=='vaxboled')throw 0
   const out=[];for(let i=0;i<SLOTS.length;i++){const e=m.slots[i];if(!e){out.push({img:null,t:null});continue}
    out.push({img:await loadImage(new File([await z.file(e.file).async('arraybuffer')],e.name,{type:e.type})),t:e.t})}
   savedSig.current=sig(out,m.bg,m.rotation||0);setSlots(out);setBg(m.bg);setRotation(m.rotation||0);setSel(null);setNotice({text:'Project loaded.'})}
  catch{setNotice({warn:1,text:'This is not a valid .vaxboled project file.'})}}
 const exportAll=async()=>{const filled=slots.map((s,i)=>[s,i]).filter(([s])=>s.img)
  if(!filled.length)return setNotice({warn:1,text:'Nothing to export yet. Add an image to at least one slot.'})
  setBusy(true)
  try{const z=new JSZip(),lines=[],low=[]
   for(const[s,i]of filled){const r=await exportSlot(SLOTS[i],s,rotation);z.file(`slot-${i+1}.png`,r.blob)
    lines.push(`slot-${i+1}.png  ${r.w}x${r.h}px  ${Math.round(r.dpi)} dpi  (print at 18x13 cm)`);if(dpiLevel(r.dpi)!=='good'&&dpiLevel(r.dpi)!=='ok')low.push(i+1)}
   z.file('README.txt','Print-ready images, 18x13 cm each (17x12 cm visible, 0.5 cm bleed).\n'+lines.join('\n'))
   download(await z.generateAsync({type:'blob',compression:'STORE'}),'vaxbo-collage-print.zip')
   const miss=slots.map((s,i)=>s.img?0:i+1).filter(Boolean)
   setNotice({warn:miss.length||low.length,text:`Exported ${filled.length} of ${SLOTS.length} images.`+(miss.length?` Empty slots skipped: ${miss.join(', ')}.`:'')+(low.length?` Low resolution in slot ${low.join(', ')}.`:'')})
  }finally{setBusy(false)}}

 const cur=sel!=null?slots[sel]:null,t=cur?.t,img=cur?.img,b=sel!=null?bleedOf(SLOTS[sel]):null
 const ref=img&&Math.max(b.w/img.w,b.h/img.h),dpi=img&&dpiOf(t.scale),lvl=img&&dpiLevel(dpi)
 const lowCount=slots.filter(s=>s.img&&dpiLevel(dpiOf(s.t.scale))in{bad:1,low:1}).length
 const T=`translate(${size.w/2+view.x}px,${size.h/2+view.y}px) scale(${view.k}) rotate(${rotation}deg) translate(${-FW/2}px,${-FH/2}px)`
 const setT=p=>patch(sel,p)

 return <div className="app">
  <header>
   <div className="brand"><h1>IKEA Växbo Collage Maker</h1>
    <span className="chip"><Lock size={13}/> Your images never leave this device. Everything runs in your browser.</span></div>
   <div className="bar">
    <button onClick={()=>setRotation(r=>r-90)} title="Rotate frame left"><RotateCcw size={18}/><span className="lbl">Rotate left</span></button>
    <button onClick={()=>setRotation(r=>r+90)} title="Rotate frame right"><RotateCw size={18}/><span className="lbl">Rotate right</span></button>
    <div className="pal"><button onClick={()=>setPal(p=>!p)} title="Background colour"><i className="dot" style={{background:bg}}/><span className="lbl">Background</span></button>
     {pal&&<div className="pop">{SW.map(c=><button key={c} className="sw" style={{background:c}} onClick={()=>setBg(c)} aria-label={c}/>)}
      <label>Custom <input type="color" value={bg} onChange={e=>setBg(e.target.value)}/></label></div>}</div>
    <span className="sep"/>
    <button onClick={save} title="Save project"><Save size={18}/><span className="lbl">Save</span></button>
    <button onClick={()=>projIn.current.click()} title="Open project"><FolderOpen size={18}/><span className="lbl">Open</span></button>
    <button className="primary" onClick={exportAll} disabled={busy}><Download size={18}/><span className="lbl">{busy?'Exporting…':'Export all'}</span></button>
    <a className="gh" href={GH_URL} target="_blank" rel="noopener noreferrer" title="View on GitHub" aria-label="GitHub"><GhIcon/></a>
   </div>
  </header>
  {notice&&<div className={'notice'+(notice.warn?' warn':'')}>{notice.warn?<TriangleAlert size={16}/>:null}<span>{notice.text}</span><button onClick={()=>setNotice(null)}><X size={14}/></button></div>}
  <main>
   <div className="canvas" ref={box} style={{background:bg}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    onContextMenu={e=>e.preventDefault()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(sel!=null)addFile(e.dataTransfer.files[0],sel)}}>
    <svg width={size.w} height={size.h}>
     <defs><pattern id="hatch" width="70" height="70" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="70" height="70" fill="rgba(255,255,255,.3)"/><rect width="16" height="70" fill="rgba(255,45,85,.85)"/></pattern></defs>
     <g style={{transform:T,transition:anim?'transform .4s ease':'none'}}>
      <image href={frameUrl} width={FW} height={FH} style={{opacity:sel==null?1:0,transition:'opacity .3s'}}/>
      {SLOTS.map((o,i)=>{const s=slots[i],on=sel===i,hide=sel!=null&&!on,B=BLEED,cx=o.x+o.w/2,cy=o.y+o.h/2
       const slot={x:o.x,y:o.y,width:o.w,height:o.h},bl={x:o.x-B,y:o.y-B,width:o.w+2*B,height:o.h+2*B},clip=on?bl:slot
       return <g key={i} data-slot={i} style={{opacity:hide?0:1,transition:'opacity .3s',pointerEvents:hide?'none':'auto'}}>
        <clipPath id={`c${i}`}><rect {...clip}/></clipPath>
        {s.img?<g clipPath={`url(#c${i})`}><rect {...clip} fill="#fff"/>
          <image href={s.img.url} x={-s.img.w/2} y={-s.img.h/2} width={s.img.w} height={s.img.h} preserveAspectRatio="none"
           transform={`translate(${cx+s.t.cx} ${cy+s.t.cy}) rotate(${s.t.rot}) scale(${s.t.scale})`}/></g>
         :<rect {...slot} fill="#111"/>}
        {!on&&sel==null&&<g pointerEvents="none"><circle cx={o.x+110} cy={o.y+110} r="70" fill="rgba(0,0,0,.55)"/>
          <text x={o.x+110} y={o.y+110} fill="#fff" fontSize="84" textAnchor="middle" dominantBaseline="central">{i+1}</text></g>}
        {on&&<g pointerEvents="none">
          <path fillRule="evenodd" fill="url(#hatch)" d={`M${bl.x} ${bl.y}h${bl.width}v${bl.height}h${-bl.width}zM${o.x} ${o.y}v${o.h}h${o.w}v${-o.h}z`}/>
          <rect {...slot} fill="none" stroke="#ffd400" strokeWidth={3/view.k}/>
          <rect {...bl} fill="none" stroke="#ff2d55" strokeWidth={2/view.k} strokeDasharray={`${8/view.k} ${5/view.k}`}/></g>}
       </g>})}
     </g>
    </svg>
    <div className="zoom"><button onClick={()=>zoom(0,0,1.3)}><Plus size={16}/></button><button onClick={()=>zoom(0,0,1/1.3)}><Minus size={16}/></button><button onClick={refit} title="Fit"><Maximize size={16}/></button></div>
    <div className="hint">{sel==null?`Click a black slot to add a photo · scroll or pinch to zoom · drag to move${lowCount?` · ${lowCount} low-res`:''}`:'Drag the photo to move it · scroll or pinch to zoom the view (finer control when zoomed in) · Shift/right-drag or two fingers to pan'}<br/><small>Generated by AI (Claude). Unofficial fan tool, not affiliated with IKEA.</small></div>
   </div>
   {sel!=null&&<aside className="panel">
    <h2>Slot {sel+1} <small>{SLOTS[sel].w>SLOTS[sel].h?'landscape':'portrait'} · 17×12 cm</small></h2>
    {!img?<><p>Choose a photo for this slot (or drop one here).</p><button className="primary" onClick={()=>fileIn.current.click()}><Upload size={16}/> Choose image</button></>:<>
     <p className="meta">{img.name} · {img.w}×{img.h}px · <b className={'q '+lvl}>{Math.round(dpi)} dpi</b></p>
     {(lvl==='bad'||lvl==='low')&&<p className={'q-warn '+lvl}><TriangleAlert size={15}/> {lvl==='bad'?'Very low resolution':'Low resolution'}: at this size the print will look {lvl==='bad'?'pixelated':'soft'}. Use a larger original or scale the photo down.</p>}
     <label>Scale <b>{Math.round(t.scale/ref*100)}%</b>
      <input type="range" min="-3" max="2.1" step="0.005" value={Math.log(t.scale/ref)} onChange={e=>setT({scale:ref*Math.exp(+e.target.value)})}/></label>
     <div className="row"><button onClick={()=>setT({scale:contain(img.w,img.h,t.rot,b.w,b.h),cx:0,cy:0})}>Fit</button>
      <button onClick={()=>setT({scale:cover(img.w,img.h,t.rot,b.w,b.h),cx:0,cy:0})}>Fill</button><button onClick={()=>setT({cx:0,cy:0})}>Center</button></div>
     <label>Rotation <b>{Math.round(norm(t.rot))}°</b>
      <input type="range" min="0" max="360" step="1" value={norm(t.rot)} onChange={e=>setT({rot:+e.target.value})}/></label>
     <div className="row"><button onClick={()=>setT({rot:norm((Math.ceil(t.rot/90)-1)*90)})}><RotateCcw size={15}/> −90°</button>
      <button onClick={()=>setT({rot:norm((Math.floor(t.rot/90)+1)*90)})}><RotateCw size={15}/> +90°</button></div>
     <div className="row"><button onClick={()=>fileIn.current.click()}><Upload size={15}/> Replace</button>
      <button onClick={()=>{setSlots(s=>s.map((o,j)=>j===sel?{img:null,t:null}:o))}}><Trash2 size={15}/> Remove</button></div></>}
    <p className="note"><i className="legend"/> <b>Strike-through border:</b> the exported print is 18×13 cm, but only the inner 17×12 cm (yellow line) is visible on the wall. The hatched 0.5 cm edge is included in the print only to prevent white borders.</p>
    <p className="note"><Lock size={12}/> Images are processed locally and never uploaded.</p>
    <button className="primary" onClick={()=>setSel(null)}>Done</button>
   </aside>}
  </main>
  <input ref={fileIn} type="file" accept="image/*" hidden onChange={e=>{addFile(e.target.files[0],sel);e.target.value=''}}/>
  <input ref={projIn} type="file" accept=".vaxboled" hidden onChange={e=>{open(e.target.files[0]);e.target.value=''}}/>
 </div>}
