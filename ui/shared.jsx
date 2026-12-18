import React,{useState,useEffect,useRef,useContext} from 'react'
import {Icon} from './brand.jsx'
import {present,fmt,unique,tableText,normalize} from '../src/analysis.js'
export const Context=React.createContext(null)
export const useApp=()=>useContext(Context)
export const tabs=['表达谱','亚细胞定位','图像','细胞系','抗体与验证','证据','下载与引用']
export const tabPages=['蛋白主页','细胞系主页','定位浏览','比较工作台']
export const pretty=k=>({'Female':'女','Male':'男','high':'高表达 · 前 25%','low':'低表达 · 后 25%','middle':'中间 50%','nd':'未检测到','missing':'没有数据','tissue':'组织来源','disease':'疾病类型','lineage':'细胞谱系','site':'取样部位','sex':'性别','rna':'RNA','ms':'质谱','icc':'ICC/IF','image':'有图像','conflict':'证据差异','qualified':'支持或增强 · 有定位图像','Enhanced':'Enhanced · 增强','Supported':'Supported · 支持','Approved':'Approved · 认可','Uncertain':'Uncertain · 不确定','human cell lines':'人细胞系','ciliated cell lines':'纤毛细胞系','iPSCs':'诱导多能干细胞','Low cancer specificity':'低癌种特异性','Cancer enhanced':'癌种增强','Cancer enriched':'癌种富集','Group enriched':'组富集','Detected in many':'多组可检出','Detected in all':'各组可检出','Detected in some':'部分组可检出','Detected in single':'单组检出','Not detected':'未检出','all':'全部','Lung':'肺','Bone':'骨','Breast':'乳腺','Ovary':'卵巢','Kidney':'肾','Skin':'皮肤','Liver':'肝','Pancreas':'胰腺','Central Nervous System':'中枢神经系统','Brain':'脑','Large Intestine':'大肠','Stomach':'胃','Prostate':'前列腺','Cervix':'宫颈','Bladder':'膀胱','Thyroid':'甲状腺','Endometrium':'子宫内膜','Esophagus':'食管','Bone Marrow':'骨髓','Blood':'血液','Pleural effusion':'胸腔积液','Cervical cancer':'宫颈癌','Brain cancer':'脑癌','Lung cancer':'肺癌','Breast cancer':'乳腺癌','Skin cancer':'皮肤癌','Bone cancer':'骨癌','Prostate cancer':'前列腺癌','Uterine cancer':'子宫癌','Ovarian cancer':'卵巢癌','Liver cancer':'肝癌','Pancreatic cancer':'胰腺癌','Thyroid cancer':'甲状腺癌','Esophageal cancer':'食管癌','Kidney cancer':'肾癌','Gastric cancer':'胃癌','Colorectal cancer':'结直肠癌','Leukemia':'白血病','Lymphoma':'淋巴瘤','Myeloma':'骨髓瘤','Bladder cancer':'膀胱癌','Non-cancerous':'非癌症','Uncategorized':'未归类','Primary':'原发','Metastasis':'转移','Other Solid Cancers':'其他实体瘤'}[k]||k||'未提供')
export function nameOf(c){return c.name||c.id}
export function useLoad(key,loader){
 const [data,set]=useState({key:null}),[it,bump]=useState(0)
 useEffect(()=>{
  const ctrl=new AbortController()
  if(key==null){set({key:null});return}
  set({key})
  Promise.resolve().then(()=>loader(ctrl.signal)).then(value=>{if(!ctrl.signal.aborted)set({key,value})}).catch(e=>{if(!ctrl.signal.aborted)set({key,error:e.message})})
  return ()=>ctrl.abort()
 },[key,it])
 return {...(data.key===key?data:{}),retry:()=>bump(x=>x+1)}
}
export function Loading({state}){return <div className="cl-empty" role="status">{state?.error?<><b>读取未完成</b><div>{state.error}</div><button onClick={state.retry}>重新加载</button></>:<><i className="cl-busy"/>正在读取数据…</>}</div>}
export function Empty({children,clear}){return <div className="cl-empty">{children}{clear&&<button onClick={clear}>清空筛选</button>}</div>}
export function Btn({icon,children,kind='',className='',...props}){return <button type="button" className={(kind?'cl-'+kind:'')+' '+className} {...props}>{icon&&<Icon i={icon}/>}{children}</button>}
export function Ext({href,children,className=''}){return href?<a className={className} href={href} target="_blank" rel="noreferrer noopener">{children}<Icon i="external" s={13}/></a>:<>{children}</>}
export function Tag({children,tone=''}){return <span className={'cl-tag '+tone}>{children}</span>}
export function Term({value,minor=false,go=false}){
 const {terms,goTo}=useApp()
 const t=terms[value]
 return <button className={'cl-term '+(minor?'minor':'')} title={[value,t?.go].filter(Boolean).join(' · ')} onClick={()=>goTo({page:2,term:value})}>{t?.zh||value}{go&&t?.go&&<small>{t.go}</small>}</button>
}
export function Terms({items=[],minor,empty='无注释',go=false}){
 return items.length?<span className="cl-wrap">{items.map(t=><Term key={t} value={t} minor={minor} go={go}/>)}</span>:<span className="cl-muted">{empty}</span>
}
export function Info({children,tone=''}){return <div className={'cl-info '+tone}><Icon i="info" s={16}/><div>{children}</div></div>}
export function Section({title,extra,children,cls=''}){return <section className={'cl-box '+cls}><div className="cl-row cl-title"><h2>{title}</h2>{extra}</div>{children}</section>}
export function CellLink({c,children}){const {goTo}=useApp();return <Btn kind="text" onClick={()=>goTo({page:1,cid:c.id})}>{children||nameOf(c)}</Btn>}
export function GeneLink({g,tab=0,children}){const {goTo}=useApp();return <Btn kind="text" onClick={()=>goTo({page:0,gid:g.id,tab,view:null})}>{children||g.name}</Btn>}
export function Pairs({items,small=false}){
 return <dl className={'cl-pairs '+(small?'cl-small':'')}>{items.map(([a,b])=><React.Fragment key={a}><dt>{a}</dt><dd>{b==null||b===''?<span className="cl-muted">未提供</span>:b}</dd></React.Fragment>)}</dl>
}
export function Select({label,value,options,onChange,empty=true,off='',...props}){
 return <label className="cl-field"><span>{label}</span><select aria-label={label} value={value||''} onChange={e=>onChange(e.target.value)} {...props}>
  {empty&&<option value="">{off||'全部'}</option>}
  {options.map(v=>Array.isArray(v)?<option key={v[0]} value={v[0]}>{v[1]}</option>:<option key={v} value={v}>{pretty(v)}</option>)}
 </select></label>
}
export function Filters({value:f,set,analysis:a,open=true}){
 const {cells,terms}=useApp()
 const [more,toggle]=useState(open)
 const options=k=>unique(cells.map(c=>c[k])).sort((a,b)=>pretty(a).localeCompare(pretty(b),'zh-CN'))
 const field=(k,label,list)=><Select label={label} value={f[k]} options={list} onChange={v=>set({...f,[k]:v})}/>
 const n=Object.values(f).filter(Boolean).length
 return <div className="cl-filters">
  <div className="cl-row">
   <label className="cl-cellsearch"><Icon i="search" s={15}/><input type="search" aria-label="筛选细胞系" placeholder="筛选细胞系或 RRID" value={f.cellText||''} onChange={e=>set({...f,cellText:e.target.value})}/></label>
   <Btn icon="filter" onClick={()=>toggle(!more)} aria-expanded={more}>{more?'收起筛选':'更多筛选'}{n?' ('+n+')':''}</Btn>
   {n>0&&<Btn kind="text" onClick={()=>set({})}>重置</Btn>}
  </div>
  {more&&<div className="cl-fields">
   {field('tissue','组织来源',options('tissue'))}{field('lineage','细胞谱系',options('lineage'))}{field('disease','疾病类型',options('disease'))}{field('sex','性别',options('sex'))}
   {field('level','RNA 表达',['high','middle','low','nd','missing'])}
   {field('modality','数据类型',['rna','ms','icc','image','conflict'])}
   {field('location','实测定位',unique(a.rows.flatMap(r=>r.loc)).map(t=>[t,terms[t]?.zh||t]))}
   {field('validation','抗体验证',['qualified','Enhanced','Supported','Approved','Uncertain'])}
   {field('condition','实验类别',unique(a.g.assays.map(a=>a.condition)))}{field('ab','抗体编号',a.totalAbs)}
   {field('site','取样部位',options('site'))}
  </div>}
 </div>
}
// Piecewise sRGB gradients mirror the two visible legends. Use the rendered
// chip's luminance to keep small numeric labels readable on either scale.
const ramps={n:[[237,246,255],[129,190,255],[21,91,191]],m:[[242,241,255],[176,169,252],[81,69,184]]}
function heatStyle(k,p){
 const ramp=ramps[k]||ramps.n,t=Math.max(0,Math.min(100,p??50))/50,j=t>=1?1:0
 const rgb=ramp[j].map((a,i)=>Math.round(a+(ramp[j+1][i]-a)*(t-j)))
 const [r,g,b]=rgb.map(v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4)
 const light=.2126*r+.7152*g+.0722*b
 return {backgroundColor:'rgb('+rgb.join(',')+')',color:light<.18?'#fff':light<.27?'#000':'#0b2549'}
}
export function CellQuant({r,k='n',heat=false}){
 const n=r?.[k],p=k==='m'?r?.mr?.pct:r?.rank?.pct
 const nd=k==='n'&&r?.status==='undetected'
 return <span title={present(n)?[nd?'低于 1 nTPM':null,n,k==='m'?'质谱相对强度':k==='t'?'TPM':'nTPM',present(p)?'P'+fmt(p):null].filter(x=>x!=null).join(' · '):'没有数据'}
 className={'cl-val '+(nd?'nd ':!present(n)?'na ':'')+(heat?'heat':'')}
 style={heat&&present(n)&&!nd?heatStyle(k,p):undefined}>
 {present(n)?<>{fmt(n,k==='m'?3:1)}{nd&&<small>未检出</small>}</>:<small>无数据</small>}</span>
}
export function Pager({n,page,set,size=15}){
 const end=Math.max(1,Math.ceil(n/size)),p=Math.min(page,end-1)
 if(!n)return null
 return <div className="cl-pager"><span>第 {p*size+1}–{Math.min(n,(p+1)*size)} 条，共 {n.toLocaleString()} 条</span>
 {end>1&&<div className="cl-wrap"><button disabled={p<=0} onClick={()=>set(0)}>首页</button><button disabled={p<=0} onClick={()=>set(p-1)}>上一页</button><span>{p+1} / {end}</span><button disabled={p+1>=end} onClick={()=>set(p+1)}>下一页</button><button disabled={p+1>=end} onClick={()=>set(end-1)}>末页</button></div>}</div>
}
export function download(name,data,type='application/octet-stream'){
 const src=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}))
 const a=document.createElement('a')
 a.href=src;a.download=name.replace(/[\\/:*?"<>|]/g,'_');a.rel='noopener'
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(src),60000)
}
export function saveRows(name,rows,format='tsv'){
 download(name+'.'+format,tableText(rows,format),({tsv:'text/tab-separated-values',csv:'text/csv',json:'application/json'})[format]+';charset=utf-8')
}
export function Exports({label,name,rows}){
 const {meta}=useApp()
 return <div className="cl-export"><span><b>{label}</b><small>{rows.length.toLocaleString()} 条记录</small></span><span className="cl-wrap">{['tsv','csv','json'].map(f=><Btn key={f} disabled={!rows.length} onClick={()=>saveRows(name+'-'+meta.version,rows,f)}>{f.toUpperCase()}</Btn>)}</span></div>
}
export function Picker({kind='all',onPick,placeholder,compact=false}){
 const {request,extras,cells}=useApp()
 const [q,change]=useState(''),[open,toggle]=useState(false),[term,debounced]=useState(''),[cur,move]=useState(0)
 const root=useRef(null),arrows=useRef(false),commit=useRef(null)
 useEffect(()=>{arrows.current=false;const t=setTimeout(()=>{debounced(q.trim());move(0)},150);return()=>clearTimeout(t)},[q])
 const load=useLoad(term&&open?kind+':'+term:null,s=>request({op:'search',q:term,kind,limit:20},s))
 const result=load.value
 const hits=term!==q.trim()?[]:term?(result?.results??[]):kind==='cell'?cells.filter(c=>['CVCL_0037','CVCL_0030','CVCL_0042','CVCL_0023','CVCL_0031'].includes(c.id)).map(c=>({...c,kind:'cell'})):extras.slice(0,6)
 const pick=v=>{if(v){commit.current=null;arrows.current=false;toggle(false);change('');debounced('');onPick(v)}}
 useEffect(()=>{if(result&&open&&commit.current===term&&q.trim()===term){commit.current=null;if(result.exact===1)pick(hits[0])}},[result])
 function key(e){
  if(e.nativeEvent?.isComposing)return
  if(e.key==='Escape'){commit.current=null;toggle(false);return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();toggle(true);commit.current=null;const k=e.key==='ArrowUp'?-1:1;move(!arrows.current&&result?.ambiguous?(k>0?0:Math.max(0,result.exact-1)):(cur+k+hits.length)%Math.max(1,hits.length));arrows.current=true}
  if(e.key==='Enter'){e.preventDefault();if(!open){toggle(true);return}if(q.trim()&&(q.trim()!==term||!result)){commit.current=q.trim();return}if(!result?.ambiguous||arrows.current)pick(hits[cur])}
 }
 return <div className={'cl-picker '+(compact?'small':'')} ref={root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){commit.current=null;arrows.current=false;toggle(false)}}}>
 <div className="cl-pickbox"><Icon i="search" s={compact?16:19}/><input type="search" aria-label={placeholder} placeholder={placeholder} value={q} onFocus={()=>toggle(true)} onClick={()=>toggle(true)} onKeyDown={key} onChange={e=>{commit.current=null;change(e.target.value);toggle(true)}} maxLength={110}/>{!compact&&<span className="cl-shortHint" aria-hidden="true">基因、别名、ID、克隆号或细胞系</span>}</div>
 {open&&<div className="cl-suggest">
  <small>{q.trim()!==term?'检索中…':result?.ambiguous?'同名或同靶标 · '+result.exact+' 个精确匹配，请选定一项或用方向键选择':!term?'常用查询':load.error||(!result?'检索中…':hits.length?'检索结果':'本版未收录。试试官方名称或唯一 ID。')}</small>
  {hits.map((r,i)=><button type="button" key={r.id} className={cur===i?'current':''} onMouseDown={e=>e.preventDefault()} onClick={()=>pick(r)} onMouseMove={()=>{arrows.current=false;move(i)}}>
   <Icon i={r.kind==='cell'?'cell':'protein'}/><span><b>{r.name}</b><small>{r.desc||r.cv||r.canonical||'细胞系'}</small></span>
   <span className="cl-small">{r.match&&r.match!==r.name?<small>{['名称或 ID','别名','抗体编号','克隆索引','描述'][r.field]} · {r.match}</small>:null}{r.id}</span>
  </button>)}
 </div>}
 </div>
}
