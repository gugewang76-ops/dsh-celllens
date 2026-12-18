import React,{useState,useMemo} from 'react'
import {useApp,Btn,Section,Picker,Select,Loading,Filters,Pager,CellQuant,CellLink,Empty,saveRows,useLoad} from './shared.jsx'
import {Icon} from './brand.jsx'
import {passes,present,flatRow,cellRow,locationRows,reason,unique} from '../src/analysis.js'
import {boardLink,decodeBoard} from '../src/share.js'
import {ControlList} from './protein.jsx'
import {Report} from './report.jsx'
export function Workbench(){
 const {s,get,setBoard}=useApp()
 const b=s.board
 const cache=useLoad(b.genes.join(','),signal=>Promise.all(b.genes.map(id=>get(id,signal))))
 return cache.value?<Board analyses={cache.value}/>:<><Loading state={cache}/>{cache.error&&<Btn onClick={()=>setBoard({...b,genes:[s.gid],focus:s.gid,order:s.gid,f:{}})}>换用当前蛋白</Btn>}</>
}
function Board({analyses:as}){
 const {s,setBoard,meta,cells,line,notify,addGene,addCell,terms,goTo}=useApp()
 const [page,setPage]=useState(0),[fold,toggle]=useState(false),[format,formatAs]=useState('tsv')
 const b=s.board
 function change(next){setPage(0);setBoard({...b,...next})}
 const focus=as.find(a=>a.g.id===b.focus)||as[0]
 const ranker=as.find(a=>a.g.id===b.order)||focus
 const rows=useMemo(()=>{
  const candidates=b.all?focus.rows:b.selected.map(v=>focus.byId.get(v)).filter(Boolean)
  const valid=r=>b.match==='all'?as.every(a=>passes(a.rows[r.i],b.f)):passes(r,b.f)
  const value=r=>b.order==='name'?r.c.name:b.metric==='icc'?ranker.rows[r.i].imageCount:ranker.rows[r.i][b.metric]
  return candidates.filter(valid).sort((l,r)=>{
   const a=value(l),v=value(r)
   if(a==null||v==null)return a==null&&v==null?0:a==null?1:-1
   return (b.asc?1:-1)*(b.order==='name'?a.localeCompare(v):a-v)||l.c.name.localeCompare(r.c.name)
  })
 },[as,b])
 const ids=rows.map(r=>r.c.id),selected=new Set(ids)
 const p=Math.max(0,Math.min(page,Math.ceil(rows.length/15)-1))
 const ctrl=focus.controls
 const candidate=type=>ctrl[type].slice(0,12).map(r=>r.c.id)
 function controlPair(){
  const high=ctrl.pos[0]
  if(!high)return
  const low=ctrl.low.find(r=>high.c.tissue&&r.c.tissue===high.c.tissue)||ctrl.low[0]
  if(!low)return
  change({selected:[high.c.id,low.c.id],all:false,f:{}})
  notify(high.c.tissue&&high.c.tissue===low.c.tissue?'已取同组织候选，需复核抗体和实际蛋白阴性。':'没有同组织低表达配对，当前为跨组织候选。')
 }
 const rm=id=>{
  const genes=b.genes.filter(k=>k!==id)
  if(!genes.length)return notify('请至少保留一个蛋白。')
  change({genes,focus:b.focus===id?genes[0]:b.focus,order:b.order===id?genes[0]:b.order,f:b.focus===id?{}:b.f})
 }
 const sortBtn=(k,label)=><button onClick={()=>change({order:k,asc:b.order===k?!b.asc:k==='name'})}>{label}{b.order===k?(b.asc?' ↑':' ↓'):<Icon i="sort" s={13}/>}</button>
 function exportView(kind){
  let file,values
  if(kind==='measurements'){
   file='expression';values=rows.flatMap(r=>as.map(a=>flatRow(a.rows[r.i],a.g,meta.version)))
  }else if(kind==='wide'){
   file='matrix-'+b.metric;values=rows.map(r=>{
    const row={version:meta.version,cell:r.c.name,cell_id:r.c.id}
    for(const a of as){
     const x=a.rows[r.i],k=a.g.name+'_'+a.g.id+'_'
     if(b.metric==='icc'){row[k+'locations']=x.loc.join('|');row[k+'assay_count']=x.assays.length}
     else if(b.metric==='m'){row[k+'MS']=x.m;row[k+'status']=present(x.m)?'quantified':'missing'}
     else {row[k+'nTPM']=x.n;row[k+'status']=x.status}
    }
    return row
   })
  }else if(kind==='cells'){file='cells';values=rows.map(r=>cellRow(r.c,meta.version))}
  else {file='locations';values=as.flatMap(a=>locationRows(a.g,meta.version,selected))}
  if(!values.length)return notify('当前没有可导出的记录。')
  saveRows('蛋白在哪里-'+file+'-'+meta.version,values,format)
 }
 return <>
 <div className="cl-identity"><div><h1>比较工作台</h1><div className="cl-subline">按实测值筛选，逐项核对入选理由与缺失证据。</div></div><div className="cl-actions cl-wrap">
  <Btn icon="save" onClick={()=>toggle(!fold)}>保存与分享</Btn>
  <Report analyses={as} rows={rows} filters={b}/>
 </div></div>
 {fold&&<Saved/>}
 <div className="cl-box cl-selectBoard">
  <div className="cl-row"><h3>蛋白 · {as.length} / 10</h3><Picker compact kind="gene" placeholder="加入基因或蛋白" onPick={v=>{addGene(v);setPage(0)}}/></div>
  <div className="cl-wrap">{as.map(a=><div className={'cl-choice '+(a===focus?'chosen':'')} key={a.g.id}>
   <button onClick={()=>change({focus:a.g.id,order:a.g.id,f:{}})} title="设为筛选依据">{a.g.name}{a===focus&&<small>筛选依据</small>}</button>
   <Btn icon="close" title={'移除 '+a.g.name} onClick={()=>rm(a.g.id)}/></div>)}</div>
  <div className="cl-row"><h3>细胞系 · {b.all?cells.length+' 株':b.selected.length+' 株'}</h3><div className="cl-wrap cl-boardscope">
   <Btn aria-pressed={!b.all} onClick={()=>change({all:false})}>手选</Btn><Btn aria-pressed={b.all} onClick={()=>change({all:true})}>全库筛选</Btn>
   <Picker compact kind="cell" placeholder="加入细胞系" onPick={v=>{addCell(v);setPage(0)}}/>
  </div></div>
  {!b.all&&<div className="cl-wrap">{b.selected.map(id=><button className="cl-chip" key={id} onClick={()=>change({selected:b.selected.filter(v=>v!==id)})} title="点击移除">{line.get(id)?.name}<Icon i="close" s={13}/></button>)}
  {b.selected.length>0&&<Btn kind="text" onClick={()=>change({selected:[]})}>清空手选</Btn>}</div>}
  <div className="cl-presets"><span>{focus.g.name} · 快速选择</span>
   <Btn onClick={()=>change({all:true,f:{level:'high',validation:'qualified'},match:'one'})}>高 RNA ＋ 验证定位图</Btn>
   <Btn disabled={!ctrl.pos.length||!ctrl.low.length} onClick={controlPair}>阳性与低表达配对</Btn>
   <Btn disabled={!ctrl.validation.length} onClick={()=>change({all:false,selected:candidate('validation'),f:{}})}>多抗体核对</Btn>
   <Btn disabled={!ctrl.reference.length} onClick={()=>change({all:false,selected:candidate('reference'),f:{}})}>高 RNA 且有质谱</Btn>
   <Btn disabled={!ctrl.low.length} onClick={()=>change({all:false,selected:candidate('low'),f:{}})}>低 RNA 背景</Btn>
  </div>
 </div>
 <Section title={'比较矩阵 · '+rows.length+' × '+as.length} extra={<div className="cl-wrap">{[['n','RNA · nTPM'],['m','质谱'],['icc','ICC/IF']].map(([k,v])=><Btn key={k} aria-pressed={b.metric===k} onClick={()=>change({metric:k})}>{v}</Btn>)}</div>}>
 <div className="cl-row"><div className="cl-wrap"><Select label="筛选作用于" empty={false} options={[[ 'one','当前蛋白 · '+focus.g.name],['all','所有已选蛋白']]} value={b.match} onChange={match=>change({match})}/></div>
 {b.all&&rows.length>0&&rows.length<=64&&<Btn kind="text" onClick={()=>change({selected:ids,all:false,f:{}})}>将结果加入手选</Btn>}</div>
 <Filters value={b.f} set={f=>change({f})} analysis={focus} open={false}/>
 <div className="cl-row cl-keyline">{b.metric==='icc'?<small>保留定位和验证状态。按列排序时以视野数为序，不能据此推断强弱。</small>:<><small>逐列按同一蛋白的百分位着色，未检出与缺测分开标记。</small><div className="cl-legend">低 <i className={b.metric==='m'?'mass':''}/> 高</div></>}</div>
 {rows.length?<div className="cl-table compare"><table><thead><tr><th>{sortBtn('name','细胞系')}</th>
 {as.map(a=><th key={a.g.id}>{sortBtn(a.g.id,a.g.name)}</th>)}
 <th>{focus.g.name} · 依据</th></tr></thead><tbody>
 {rows.slice(p*15,p*15+15).map(r=><tr key={r.c.id}><td><CellLink c={r.c}/></td>
 {as.map(a=>{
  const x=a.rows[r.i]
  return <td key={a.g.id}>{b.metric==='icc'?<button className="cl-matrixIF" disabled={!x.assays.length} title={unique(x.assays.map(q=>q.ab+' '+q.validation)).join(' · ')} onClick={()=>goTo({page:0,gid:a.g.id,tab:2,view:{cell:r.c.id}})}>
  {x.loc.map(t=>terms[t]?.zh||t).join('、')||(x.assays.length?'未标位置':'无数据')}{x.qualified.length>0&&<Icon i="check" s={14}/>}</button>:<CellQuant r={x} k={b.metric} heat/>}</td>
 })}<td className="cl-reason">{reason(r)}{r.conflict&&<small>{r.conflict}</small>}</td></tr>)}</tbody></table></div>:
 <Empty clear={()=>change({all:true,f:{}})}>没有符合条件的细胞系。可放宽筛选或改用全库。</Empty>}
 <Pager n={rows.length} size={15} page={p} set={setPage}/>
 <div className="cl-wrap cl-exportBar"><Select label="导出格式" value={format} options={['tsv','csv','json'].map(x=>[x,x.toUpperCase()])} empty={false} onChange={formatAs}/>
 {Object.entries({wide:'当前矩阵',measurements:'表达明细',locations:'定位注释',cells:'细胞系'}).map(([k,v])=><Btn key={k} icon="download" disabled={!rows.length} onClick={()=>exportView(k)}>{v}</Btn>)}</div>
 </Section>
 <ControlList a={focus} selected={selected}/>
 </>
}
function Saved(){
 const {s,cells,meta,setBoard,notify}=useApp()
 const storage='celllens.saved.1.'+meta.version
 const [saved,load]=useState(()=>{try{const a=JSON.parse(localStorage.getItem(storage)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.name==='string'&&typeof x.hash==='string').slice(0,24):[]}catch{return []}})
 const link=boardLink(s.board,meta.version,location.href)
 const [input,type]=useState(''),[title,name]=useState('')
 const persist=next=>{try{localStorage.setItem(storage,JSON.stringify(next));load(next);notify('已更新本机浏览器记录')}catch{notify('浏览器存储不可用，可复制链接。')}}
 const restore=u=>{try{setBoard(decodeBoard(u,meta.version,cells));notify('已恢复比较条件')}catch(e){notify(e.message)}}
 return <Section title="保存与分享">
 <p>保存到当前浏览器。链接只含数据版本、选择和筛选条件。请在使用相同数据版本的「蛋白在哪里」中打开，或将链接粘贴到下方恢复。不会附带登录凭据和实验记录。</p>
 <div className="cl-wrap"><input placeholder="比较名称" value={title} onChange={e=>name(e.target.value.slice(0,50))}/>
 <Btn icon="save" onClick={()=>persist([{name:title.trim()||'比较 '+(saved.length+1),hash:new URL(link).hash},...saved].slice(0,24))}>保存当前</Btn>
 <Btn icon="link" onClick={async()=>{try{await navigator.clipboard.writeText(link);notify('比较链接已复制')}catch{type(link);notify('浏览器未授权复制，请选择文本手动复制')}}}>复制比较链接</Btn>
 <input type="text" aria-label="比较链接" value={input} onFocus={e=>e.target.select()} onChange={e=>type(e.target.value)} placeholder="在此粘贴比较链接"/>
 <Btn onClick={()=>restore(input)} disabled={!input}>恢复</Btn></div>
 {saved.length>0&&<div className="cl-wrap">{saved.map((v,i)=><span className="cl-choice" key={i}><button onClick={()=>restore(v.hash)}>{v.name}</button><Btn title="移除收藏" icon="close" onClick={()=>persist(saved.filter((_,j)=>j!==i))}/></span>)}</div>}
 </Section>
}
