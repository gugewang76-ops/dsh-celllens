import React,{useState,useRef,useEffect,useMemo} from 'react'
import {useApp,Btn,Tag,Terms,Info,Section,Select,CellLink,Empty,Ext,Pairs,Picker,download,pretty,saveRows,useLoad} from './shared.jsx'
import {Icon} from './brand.jsx'
import {unique,fmt,proteinURL,condZh} from '../src/analysis.js'
import {hpaField,hpaChannel as chanUrl} from './hpa.js'
import {decodeFile,renderPlane} from './tiff.js'
import {NewNote,NoteTable} from './notes.jsx'
const palette={green:['目标蛋白','#56df94'],blue:['细胞核','#83a5ff'],red:['微管','#fa817a'],yellow:['内质网','#f3d261']}
const channelName=(img,k)=>({Nucleus:'细胞核',Microtubules:'微管','Target protein':'目标蛋白',ER:'内质网',Mitochondria:'线粒体'}[img.channels[k]]||img.channels[k]||palette[k]?.[0])
function SourceLinks({item,variant='viewer',local=false,originalChannel=null}){
 const record=item.hpa
 const isTile=variant==='tile',isHero=variant==='hero'
 const Panel=isTile||isHero?'figcaption':'div'
 if(!record)return <Panel className="cl-proof cl-proofMissing">来源信息不完整，链接已停用</Panel>
 const {provider,gene,geneId,antibody,cellLine,condition,field,stack,section,experiment,original}=record
 const label=[gene,geneId,cellLine,antibody,field].join(' · ')
 const shared=record.sharedWith.length
 const names=record.sharedWith.map(s=>s.gene+' ('+s.geneId+')').join('、')
 const title=[provider+' v26',label,pretty(condition),stack?'Z '+stack.index+'/'+stack.planes:''].filter(Boolean).join(' · ')
 const open=(kind,href,caption,tip)=><a data-link={kind} href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" title={tip+' · '+title} aria-label={caption+' · '+label}>
  {caption}{kind!=='section'&&<Icon i="external" s={isTile?11:12}/>}
 </a>
 const z=stack?'Z '+stack.index+'/'+stack.planes:null
 return <Panel className={'cl-proof '+variant+(local?' local':'')} data-field={record.prefix} data-gene={geneId}>
  {local&&<span className="cl-localOnly">来源为本地文件，未核实与 HPA 的对应关系</span>}
  <span className="cl-attribution">
   {local?<span>仅供对照</span>:!isTile&&<span>来源</span>}
   {open('section',section,'HPA v26','打开 '+provider+' 的'+pretty(condition)+'实验表')}
   {!isTile&&!isHero&&<span className="cl-fieldIdentity" title={title}><b>{gene}</b> · {cellLine} · {antibody} · {field}</span>}
   {shared>0&&<span className="cl-sharedField" title={'这张图也关联 '+names+'。请核对抗体特异性。'}>共用图像</span>}
   {z&&<span className="cl-depth" title="此图为该光学切片。HPA 可能默认打开同一组的另一层">{z}</span>}
  </span>
  <span className="cl-sourceActions">
   {open('record',experiment,record.direct?'实验记录':'实验列表',stack?'打开 HPA 对应层扫记录，默认焦面可能不同':'在 HPA 核对细胞系、抗体与此视野')}
   {originalChannel&&!local&&open('raw',chanUrl(item.img,originalChannel,true),'原始 TIFF','从 HPA 获取当前通道的原始 TIFF.gz')}
   {open('photo',original,local?'HPA 原图':'查看原图','HPA 官方合并 JPEG，保留来源视野，不应用本页显示设置')}
  </span>
 </Panel>
}
export function imageItems(g){
 return g.assays.flatMap(v=>v.images.map((img,j)=>({a:v,img,hpa:hpaField(g,v,img),representative:img.selected||(!v.images.some(i=>i.selected)&&j===0)})))
}
async function cached(request,item,ch,s,raw=false){
 const input={op:'image',key:item.img.key,id:item.img.key.split('/')[0],ch,raw}
 const first=await request(input,s)
 if(!first.content)return null
 const decode=b=>Uint8Array.from(atob(b),v=>v.charCodeAt(0))
 const parts=[decode(first.content)]
 for(let i=1;i<first.parts;i+=5){
  const results=await Promise.all(Array.from({length:Math.min(5,first.parts-i)},(_,j)=>request({...input,chunk:i+j},s)))
  for(const part of results)parts.push(decode(part.content))
 }
 const blob=new Blob(parts,{type:raw?'application/gzip':'image/jpeg'})
 if(blob.size!==first.size)throw Error('图像接收不完整，请重试。')
 return blob
}
function usePicture(item,ch='merged',network=false){
 const {request}=useApp()
 const [src,set]=useState(null)
 const key=item?item.img.key+'-'+ch:''
 useEffect(()=>{
  set(null)
  if(!item?.hpa)return
  const ctrl=new AbortController()
  let url
  cached(request,item,ch,ctrl.signal).then(blob=>{
   if(ctrl.signal.aborted)return
   if(blob){url=URL.createObjectURL(blob);set({key,url,cached:true,blob})}
   else if(network)set({key,url:ch==='merged'?item.img.url:chanUrl(item.img,ch),cached:false})
   else set({key,remote:true})
  }).catch(()=>{if(!ctrl.signal.aborted)set({key,error:true})})
  return ()=>{
   ctrl.abort()
   // Let pending <img> reads finish across a rapid gallery or visibility change.
   if(url)setTimeout(()=>URL.revokeObjectURL(url),1500)
  }
 },[key,network])
 return src?.key===key?src:null
}
function Thumb({item,remote=false,hero=false}){
 const pic=usePicture(item,'merged',remote)
 const [failed,fail]=useState('')
 if(!item)return <div className="cl-noimage"><Icon i="photo" s={28}/>暂无细胞系图像</div>
 if(!pic?.url||failed===pic?.url)return <div className="cl-noimage"><Icon i="photo" s={hero?32:20}/>{pic?.remote?'按需载入 HPA 图像':pic?.error||failed?'图像暂不可用':'正在读取'}</div>
 return <img src={pic.url} referrerPolicy="no-referrer" alt={item.a.cellName+' · '+item.a.ab+' · Human Protein Atlas'} loading={hero?'eager':'lazy'} onError={()=>fail(pic.url)}/>
}
function GalleryTile({entry,active,choose}){
 const ref=useRef()
 const [visible,watch]=useState(false)
 useEffect(()=>{
  const obs=new IntersectionObserver(([e])=>watch(e.isIntersecting),{root:ref.current.closest('.cl-strip')})
  obs.observe(ref.current)
  return ()=>obs.disconnect()
 },[])
 const pic=usePicture(visible?entry:null)
 const title=entry.a.cellName+' · '+entry.a.ab+' · '+entry.img.prefix
 return <figure ref={ref} className={'cl-galleryItem'+(active?' selected':'')}>
 <button type="button" className={active?'active':''} aria-pressed={active} onClick={()=>choose(entry.img.key)} title={title}>
 <span className="cl-previewTile">{pic?.url?<img src={pic.url} alt="" loading="lazy" referrerPolicy="no-referrer"/>:<Icon i="photo" s={20}/>}</span>
 <span><b>{entry.a.cellName}</b><small>{entry.a.ab} · {entry.img.prefix.split('/').at(-1)}</small></span>
 </button>
 <SourceLinks item={entry} variant="tile"/>
 </figure>
}
export function HeroImage({a}){
 const {showTab}=useApp()
 const all=imageItems(a.g)
 const sample=all.find(x=>x.a.cell==='CVCL_0037'&&x.a.locs.length)||all.find(x=>x.a.locs.length)||all[0]
 if(!sample)return <div className="cl-heroImg"><Thumb/></div>
 return <figure className="cl-heroFigure">
 <button type="button" className="cl-heroImg" aria-label="查看显微图像" onClick={()=>showTab(2,{key:sample.img.key})}>
 <Thumb item={sample} hero/>
 <div className="cl-heroCap"><span><Icon i="expand" s={15}/> 查看图像</span><b>{sample.a.cellName} · {sample.a.ab}</b><small>Human Protein Atlas · ICC/IF · {sample.img.prefix.split('/').at(-1)}</small></div>
 </button>
 <SourceLinks item={sample} variant="hero"/>
 </figure>
}
function Layer({item,ch,network,visible,loaded,issue}){
 const pic=usePicture(item,ch,network)
 useEffect(()=>{if(pic?.remote||pic?.error)issue(ch,pic?.remote?'remote':'error')},[pic])
 if(!pic?.url)return null
 return <img src={pic.url} style={{opacity:visible?1:0}} draggable={false} referrerPolicy="no-referrer" onLoad={e=>loaded(ch,e.currentTarget.naturalWidth,e.currentTarget.naturalHeight,pic)} onError={()=>issue(ch,'error')} alt={channelName(item.img,ch)}/>
}
function Canvas({item,network,setNetwork}){
 const {request,meta,line,terms,notify,notes}=useApp()
 const {a,img}=item
 const channels=Object.keys(palette).filter(k=>img.channels[k])
 const [visible,set]=useState(()=>channels.filter(c=>img.url.includes('_'+c)))
 const [available,assets]=useState({}),[zoom,scale]=useState(1),[offset,offsetTo]=useState([0,0])
 const [light,bright]=useState(100),[contrast,adjust]=useState(100),[size,resize]=useState([560,400])
 const [raw,viewRaw]=useState(null),[rawCh,chooseRaw]=useState(channels.includes('green')?'green':channels[0])
 const [pending,wait]=useState(false),[mark,tag]=useState(null),[point,focus]=useState(false)
 const [pos,readAt]=useState(null),[max,expand]=useState(false)
 const frame=useRef(),canvas=useRef(),drag=useRef(null),picker=useRef(),ctrl=useRef()
 const current=raw?.data
 const w=raw?.w||channels.map(k=>available[k]?.w).find(Boolean)||2048,h=raw?.h||channels.map(k=>available[k]?.h).find(Boolean)||2048
 const factor=Math.min(size[0]/w,size[1]/h)*zoom
 const px=raw?raw.meta.pixel:img.pixel
 const bar=px?[100,50,20,10,5,2,1,.5,.1].find(k=>k*factor/px<size[0]*.27):null
 const nAvailable=channels.filter(k=>available[k]?.w).length
 const needs=channels.filter(k=>available[k]==='remote')
 const bad=channels.filter(k=>available[k]==='error')
 const marks=notes.filter(n=>n.imageKey===img.key&&Number.isFinite(n.x)&&Number.isFinite(n.y))
 function loaded(k,w,h,pic){assets(x=>({...x,[k]:{w,h,blob:pic.blob}}))}
 function issue(k,v){assets(x=>x[k]===v?x:{...x,[k]:v})}
 function reset(){scale(1);offsetTo([0,0]);bright(100);adjust(100)}
 useEffect(()=>{
  const observer=new ResizeObserver(([v])=>resize([v.contentRect.width,v.contentRect.height]))
  observer.observe(frame.current)
  const esc=e=>{if(e.key==='Escape')expand(false)}
  window.addEventListener('keydown',esc)
  return ()=>{observer.disconnect();window.removeEventListener('keydown',esc);ctrl.current?.abort()}
 },[])
 useEffect(()=>renderPlane(canvas.current,raw),[raw])
 function coords(e){
  const b=frame.current.getBoundingClientRect()
  const x=(e.clientX-b.left-b.width/2-offset[0])/(w*factor)+.5
  const y=(e.clientY-b.top-b.height/2-offset[1])/(h*factor)+.5
  if(x<0||x>=1||y<0||y>=1)return null
  const col=Math.floor(x*w),row=Math.floor(y*h)
  return {x,y,col,row,value:current?.[row*w+col]}
 }
 function down(e){
  if(point){
   const c=coords(e)
   if(!c)return
   tag(c);focus(false);return
  }
  drag.current=[e.clientX-offset[0],e.clientY-offset[1]]
  e.currentTarget.setPointerCapture(e.pointerId)
 }
 function move(e){
  if(drag.current)offsetTo([e.clientX-drag.current[0],e.clientY-drag.current[1]])
  if(raw)readAt(coords(e))
 }
 async function loadRaw(file){
  if(pending)return
  wait(true);ctrl.current=new AbortController()
  try{
   const blob=file||await cached(request,item,rawCh,ctrl.current.signal,true)
   if(!blob){notify('此通道未缓存。请下载 TIFF.gz 后选择「打开本地 TIFF」。');return}
   const plane=await decodeFile(blob)
   const trusted=!file
   viewRaw({...plane,blob,local:!trusted,title:file?.name||img.prefix.split('/')[1]+'_'+rawCh+'.tif.gz',ch:rawCh})
   reset();readAt(null)
  }catch(e){if(e.name!=='AbortError')notify(e.message)}
  finally{wait(false)}
 }
 const rawHref=chanUrl(img,rawCh,true)
 const clickZoom=z=>{scale(Math.max(.5,Math.min(10,z)));if(z<=1)offsetTo([0,0])}
 const isReady=raw||nAvailable>0
 const local=raw?.local
 return <>
 <div className={'cl-viewwrap '+(max?'full':'')}>
 <div className="cl-stage">
 <SourceLinks item={item} local={local} originalChannel={raw?.ch}/>
 <div className={'cl-canvas '+(point?'pick':'')} ref={frame} onPointerDown={down} onPointerMove={move} onPointerUp={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null} onPointerLeave={()=>readAt(null)}
 onDoubleClick={()=>clickZoom(zoom>1?1:2)} onWheel={e=>{if(e.altKey){e.preventDefault();clickZoom(zoom*(e.deltaY>0?.86:1.18))}}}>
   <div className="cl-layer" style={{width:w*factor,height:h*factor,transform:'translate(-50%,-50%) translate('+offset[0]+'px,'+offset[1]+'px)',filter:'brightness('+light+'%) contrast('+contrast+'%)'}}>
    {channels.map(k=><Layer key={k} item={item} ch={k} loaded={loaded} issue={issue} network={network} visible={!raw&&visible.includes(k)}/>)}
    {raw&&<canvas ref={canvas}/>}
    {!local&&marks.map((n,i)=><span key={n.id} className="cl-pin" style={{left:n.x*100+'%',top:n.y*100+'%'}} title={n.cellLabel||'本地标记'}>{i+1}</span>)}
    {mark&&<span className="cl-pin temp" style={{left:mark.x*100+'%',top:mark.y*100+'%'}}>+</span>}
   </div>
   {!isReady&&<div className="cl-noimage">{needs.length?'可从 HPA 载入本视野':bad.length?'图像暂不可用，请尝试来源链接':'正在加载通道…'}</div>}
   {bar&&isReady&&<div className="cl-bar" style={{width:bar*factor/px}}>{bar} µm</div>}
   <span className="cl-mode">{raw?(local?'本地文件 · ':'HPA · ')+raw.bits+' 位 TIFF':'JPEG 通道合成'}</span>
   <small className="cl-source">{pos&&raw?'x '+pos.col+'  y '+pos.row+'  原值 '+pos.value:local?'本地文件 · 未验证对应关系':'Human Protein Atlas'}</small>
 </div>
 <div className="cl-zoom"><Btn onClick={()=>clickZoom(zoom/1.3)} aria-label="缩小">−</Btn><input aria-label="缩放" type="range" min=".5" max="10" step=".05" value={zoom} onChange={e=>clickZoom(+e.target.value)}/><Btn onClick={()=>clickZoom(zoom*1.3)} aria-label="放大">+</Btn>
 <b>{Math.round(zoom*100)}%</b><Btn icon="undo" onClick={reset} title="还原显示"/><Btn icon={max?'close':'expand'} onClick={()=>expand(!max)} title={max?'退出大图':'放大查看'}/></div>
 </div>
 <div className="cl-layerControls">
 <div className="cl-row"><h3>{raw?'原文件':'显示通道'}</h3>{!raw&&<small>{nAvailable}/{channels.length} 已载入</small>}</div>
 {raw?<><p>{raw.title}</p><small>{w} × {h} · {raw.bits} bit<br/>显示窗 {raw.min}–{raw.max} · 移动鼠标查原值</small><Btn onClick={()=>{viewRaw(null);reset()}}>返回 JPEG</Btn>
 <Btn icon="download" onClick={()=>download(raw.title,raw.blob)}>保存原文件</Btn>{raw.xml&&<Btn onClick={()=>download(raw.title+'.xml',raw.xml,'text/xml')}>导出 OME-XML</Btn>}</>:
 channels.map(k=><button key={k} className="cl-channel" aria-pressed={visible.includes(k)} onClick={()=>set(v=>v.includes(k)?v.filter(x=>x!==k):[...v,k])}><i style={{background:palette[k][1]}}/>{channelName(img,k)}<span>{available[k]?.blob?<Icon i="download" s={14}/>:''}</span>{visible.includes(k)?<Icon i="check"/>:<small>关</small>}</button>)}
 {!raw&&needs.length>0&&!network&&<Btn kind="primary" onClick={()=>setNetwork(true)}>从 HPA 载入</Btn>}
 {!raw&&bad.length>0&&<small>加载失败 · {bad.map(k=>channelName(img,k)).join(' / ')}</small>}
 {[['亮度',light,bright],['对比度',contrast,adjust]].map(([label,v,fn])=><label className="cl-slider" key={label}><span>{label}<small>{v}%</small></span><input aria-label={label} type="range" min="0" max="300" value={v} onChange={e=>fn(+e.target.value)}/></label>)}
 <Btn disabled={!isReady||local} icon="location" aria-pressed={point} onClick={()=>{if(max)expand(false);focus(!point)}}>{point?'点选一个细胞':'标记细胞'}</Btn>
 </div>
 </div>
 {mark&&!local&&<NewNote item={item} point={mark} bits={raw?.bits} channel={raw?.ch} close={()=>tag(null)}/>}
 {raw?.local&&<Info tone="amber">这是你选择的本地 TIFF。应用不会把文件名或像素当作 HPA 的测量或自动关联至当前抗体。下方注释仅描述此前选定的 HPA 视野。</Info>}
 <div className="cl-tableview"><div><div className="cl-row"><h3>视野记录</h3><Tag>{pretty(a.validation)}</Tag></div>
 <Pairs small items={[[ '细胞系',<CellLink c={line.get(a.cell)}/>],['实验类别',pretty(a.condition)],['观察定位',<Terms items={unique(a.locs.map(l=>l.term))} empty="无定位注释"/>],['编号 / 克隆',a.ab+' · '+(a.clonality||'未提供')+' · 克隆号未给出'],['像素尺寸',img.pixel?img.pixel+' µm/px':null],['物镜 / 曝光',raw&&!local?[raw.meta.objective||'未提供',raw.meta.exposure||'未提供'].join(' / '):null],['固定 / 透化',null],['细胞比例 / 强度',null]]}/>
 </div><div>
 <h3>获取原文件</h3>
 {item.hpa?.sharedWith.length>0&&<details className="cl-sharedHelp">
  <summary>这张图也收录在其他 {item.hpa.sharedWith.length} 个基因条目下，需核对抗体特异性</summary>
  <p>同一张图只能算一次观察。请结合抗体验证记录判断信号能否归属于当前蛋白。</p>
  <div className="cl-wrap">{item.hpa.sharedWith.map(v=><Ext key={v.geneId} href={v.experiment}>{v.gene} · {v.geneId}</Ext>)}</div>
 </details>}
 {item.hpa?.stack&&<small className="cl-stackHelp">该视野对应第 {item.hpa.stack.index} 层，共 {item.hpa.stack.planes} 层。HPA 可能从同组的其他焦面打开。「查看原图」直达本层。</small>}
 <p>「查看原图」打开 HPA 发布的合并 JPEG。单通道原始文件请先选通道，再下载 TIFF.gz。拖动平移，双击缩放。</p>
 <div className="cl-wrap"><Select label="源通道" options={channels.map(c=>[c,channelName(img,c)])} value={rawCh} onChange={chooseRaw} empty={false}/>
 <Ext href={rawHref}>原始 TIFF.gz</Ext><Ext href={chanUrl(img,rawCh)}>高清 JPEG</Ext></div>
 <div className="cl-wrap"><Btn onClick={()=>loadRaw(null)} disabled={pending}>{pending?'读取中…':'打开缓存 TIFF'}</Btn><Btn onClick={()=>picker.current?.click()}>打开本地 TIFF</Btn><input hidden type="file" accept=".tif,.tiff,.gz" ref={picker} onChange={e=>{const f=e.target.files[0];e.target.value='';if(f)loadRaw(f)}}/></div>
 <div className="cl-wrap"><Ext href={item.hpa?.section}>HPA 实验表</Ext>{available[rawCh]?.blob&&<Btn kind="text" icon="download" onClick={()=>download(img.prefix+'_'+rawCh+'.jpg',available[rawCh].blob)}>保存通道 JPEG</Btn>}
 <Btn kind="text" icon="download" onClick={()=>saveRows(a.ab+'-'+img.prefix,{dataVersion:meta.version,credit:'Human Protein Atlas',doi:meta.sources[1].doi,source:img.url,hpa:item.hpa,assay:a,image:img,singleChannelTiffs:channels.map(c=>chanUrl(img,c,true))},'json')}>视野元数据</Btn></div>
 <small>TIFF 是否开放由 HPA 决定。载入时仅解码单平面未压缩灰度 8/16 位 TIFF。未缓存或未开放不代表染色阴性。</small>
 </div></div>
 <NoteTable imageKey={img.key}/>
 </>
}

export function Viewer({a}){
 const {s,terms,line}=useApp()
 const v=s.view||{}
 const [f,filter]=useState(()=>({cell:v.cell||'',condition:v.condition||'',loc:'',ab:v.ab||'',gallery:v.key?'all':'rep'}))
 const [selected,choose]=useState(v.key),[remoteKey,allow]=useState('')
 const items=useMemo(()=>imageItems(a.g),[a])
 const focus=items.filter(i=>(f.gallery==='all'||i.representative)&&(!f.cell||i.a.cell===f.cell)&&(!f.condition||i.a.condition===f.condition)&&(!f.loc||i.a.locs.some(l=>l.term===f.loc))&&(!f.ab||i.a.ab===f.ab))
 const item=focus.find(i=>i.img.key===selected)||focus[0]
 const network=!!item&&remoteKey===item.img.key
 const setNetwork=value=>allow(value?item?.img.key:'')
 const act=k=>val=>{filter(old=>({...old,[k]:val}));choose(null)}
 if(!items.length)return <Empty>该蛋白没有可用的人细胞系视野链接。<Ext href={proteinURL(a.g)+'/subcellular'}>在 HPA 核对</Ext></Empty>
 return <Section title={'ICC/IF 图像 · '+focus.length+' / '+items.length} extra={<div className="cl-wrap"><Btn aria-pressed={f.gallery==='rep'} onClick={()=>act('gallery')('rep')}>代表视野</Btn><Btn aria-pressed={f.gallery==='all'} onClick={()=>act('gallery')('all')}>全部图像</Btn></div>}>
 <div className="cl-fields">
  <Select label="细胞系" options={unique(items.map(i=>i.a.cell)).map(id=>[id,line.get(id).name])} onChange={act('cell')} value={f.cell}/>
  <Select label="定位模式" options={unique(items.flatMap(i=>i.a.locs.map(x=>x.term))).map(t=>[t,terms[t]?.zh||t])} onChange={act('loc')} value={f.loc}/>
  <Select label="实验类别" options={unique(items.map(i=>i.a.condition))} onChange={act('condition')} value={f.condition}/>
  <Select label="抗体编号" options={unique(items.map(i=>i.a.ab))} onChange={act('ab')} value={f.ab}/>
 </div>
 <div className="cl-row cl-galleryHelp"><small>图像来自 Human Protein Atlas（HPA）。实验记录可回看官网，原图为 HPA 合并 JPEG。缩略图仅用缓存。</small><label><input type="checkbox" checked={network} onChange={e=>setNetwork(e.target.checked)} disabled={!item}/> 联网加载当前视野</label></div>
 {!item?<Empty clear={()=>filter({gallery:'all'})}>无匹配视野。</Empty>:<>
 <div className="cl-strip">{focus.map(entry=><GalleryTile key={entry.img.key} entry={entry} active={item===entry} choose={choose}/>)}</div>
 <Canvas item={item} key={item.img.key} network={network} setNetwork={setNetwork}/>
 <Info>HPA 定位注释以细胞系、抗体及实验类别为单位，一条记录可包含多个视野。单细胞标记来自本地复核。不能把整张视野的标签自动分配给每个细胞。</Info>
 </>}
 </Section>
}
