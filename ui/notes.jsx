import React,{useRef,useState,useEffect} from 'react'
import {useApp,Btn,Info,Empty,Select,Pairs,Section,Tag,saveRows,CellLink,GeneLink,Ext} from './shared.jsx'
import {fmt} from '../src/analysis.js'
const details=[['sample','样本 / 批次'],['condition','处理条件'],['culture','培养条件'],['state','分化状态'],['confluence','汇合度 %','pct'],['passage','传代'],['provider','来源机构'],['str','STR 鉴定与日期'],['mycoplasma','支原体检测与日期'],['fixation','固定 / 透化'],['objective','物镜'],['exposure','曝光时间'],['clone','抗体克隆号'],['validation','验证方法与结果'],['bioN','生物学重复','count'],['techN','技术重复','count'],['proportion','该定位细胞 %','pct'],['positive','阳性细胞 %','pct'],['submitter','记录者'],['source','依据 / 数据版本'],['remark','备注']]
const categories={phase:['未判定','间期','有丝分裂期','其他'],intensity:['未评估','未见信号','弱','中','强'],role:['未分类','主要定位','附加定位','少数细胞定位'],origin:['本地观察','本地预测']}
const blank={phase:'未判定',intensity:'未评估',role:'未分类',origin:'本地观察'}
function useRecord({item,point,bits,channel,close,a}){
 const {saveNotes,meta,main,s,notify}=useApp()
 const gene=a?.g||main.value.g
 const [r,set]=useState({...blank,loc:item?.a.locs[0]?.term||'',cellLabel:'',ab:item?.a.ab||''})
 const uniqueId=()=>crypto.randomUUID()
 function submit(ev){
  ev.preventDefault()
  const data={...r,id:uniqueId(),version:meta.version,created:new Date().toISOString(),gene:gene.id,symbol:gene.name,cell:item?.a.cell||s.cid,ab:item?.a.ab||r.ab,
   condition:r.condition||item?.a.condition||'',imageKey:item?.img.key||null,imageUrl:item?.img.url||null,
   x:point?.x??null,y:point?.y??null,col:point?.col??null,row:point?.row??null,rawValue:point?.value??null,rawChannel:channel||null,bits:bits||null}
  saveNotes(old=>[...old,data])
  notify('已添加到本次会话。关闭页面前可导出 JSON。');close()
 }
 return {r,set,submit}
}
export function NewNote(props){
 const {item,point,close}=props
 const {terms,s,main,line}=useApp()
 const {r,set,submit}=useRecord(props)
 const change=k=>v=>set(old=>({...old,[k]:v}))
 const current=line.get(item?.a.cell||s.cid)
 return <form className="cl-noteform" onSubmit={submit}>
 <h3>{main.value?.g.name} · {current?.name} {item?' · '+item.a.ab:''} {point?' · 像素 ('+point.col+', '+point.row+')':''}</h3>
 <p>仅保留在当前页面。不要填写可识别个人身份的信息。所有观察和预测均单独展示，不参与公共数据排名。</p>
 <div className="cl-fields">
 <label className="cl-field"><span>{point?'细胞标记':'记录名称'}</span><input required maxLength={60} value={r.cellLabel} onChange={e=>change('cellLabel')(e.target.value)} placeholder={point?'例如 C01':'样本代号'}/></label>
 <Select label="记录类型" options={categories.origin} value={r.origin} empty={false} onChange={change('origin')}/>
 <Select label="定位" options={Object.entries(terms).map(([k,v])=>[k,v.zh])} off="未判定" value={r.loc} onChange={change('loc')}/>
 {Object.entries({phase:'周期',role:'定位范围',intensity:'染色强度'}).map(([k,v])=><Select key={k} label={v} options={categories[k]} empty={false} value={r[k]} onChange={change(k)}/>)}
 {!item&&<label className="cl-field"><span>抗体编号</span><input maxLength={80} value={r.ab} onChange={e=>change('ab')(e.target.value)}/></label>}
 {details.map(([k,label,t])=><label key={k} className="cl-field"><span>{label}</span><input aria-label={label} maxLength={220} type={t?'number':'text'} min={t==='count'?1:0} max={t==='pct'?100:99999} step={t==='pct'?.01:1} value={r[k]??''} onChange={e=>change(k)(t&&e.target.value!==''?Number(e.target.value):e.target.value)}/></label>)}
 </div>
 <div className="cl-wrap"><button type="submit" className="cl-primary">保存记录</button><Btn onClick={close}>取消</Btn></div>
 </form>
}
export function NoteTable({gene,cell,imageKey,edit=false}){
 const {notes,line,terms,saveNotes}=useApp()
 const [confirm,set]=useState(null)
 const rows=notes.filter(r=>(!gene||r.gene===gene)&&(!cell||r.cell===cell)&&(!imageKey||r.imageKey===imageKey))
 if(!rows.length)return edit?<Empty>还没有本地记录。可在图像里标记细胞，或在当前蛋白和细胞系下记录一组实验信息。</Empty>:null
 return <Section title={'本地记录 · '+rows.length} extra={<Tag tone="neutral">单独记录</Tag>}>
 {rows.map((r,i)=><details key={r.id} className="cl-noteEntry"><summary>{r.imageKey&&imageKey?(i+1)+' · ':''}{r.cellLabel} · {r.symbol} / {line.get(r.cell)?.name} · {r.origin} · {terms[r.loc]?.zh||'未定'} · {r.intensity}</summary>
 <Pairs small items={[['编号与克隆',[r.ab,r.clone].filter(Boolean).join(' / ')],['位置与周期',[r.role,r.phase].join(' · ')],
 ...(r.imageKey?[[ '图中位置',r.col+', '+r.row+' · '+r.imageKey],['像素原值',r.rawValue==null?null:r.rawValue+' · '+r.rawChannel+' · '+r.bits+' bit']]:[]),...details.filter(([k])=>k!=='clone'&&r[k]!=null&&r[k]!=='').map(([k,t])=>[t,r[k]]),['记录时间',r.created]]}/>
 {edit&&<Btn onClick={()=>{if(confirm===r.id){saveNotes(old=>old.filter(n=>n.id!==r.id));set(null)}else set(r.id)}}>{confirm===r.id?'确认移除本条':'移除'}</Btn>}
 </details>)}
 </Section>
}
export function Library({close,a}){
 const {s,notes,saveNotes,meta,terms,line,notify,get}=useApp()
 const [editing,edit]=useState(false),[error,issue]=useState('')
 const pick=useRef(),dlg=useRef()
 useEffect(()=>{const escape=e=>{if(e.key==='Escape')close()};window.addEventListener('keydown',escape);dlg.current?.focus();return()=>window.removeEventListener('keydown',escape)},[])
 async function load(file){
  issue('')
  try{
   if(!file||file.size>3e6)throw Error('仅能导入不超过 3 MB 的记录。')
   const input=JSON.parse(await file.text())
   if(!Array.isArray(input)||input.length>500||!input.length||new Set(input.map(v=>v?.gene)).size>50)throw Error('请使用本版导出的 JSON，单批最多 500 条、50 个基因。')
   const result=[],seen=new Set(notes.map(n=>n.id))
   for(const r of input){
    if(!r||typeof r!=='object'||r.version!==meta.version||!line.has(r.cell)||!/^[a-f0-9-]{36}$/.test(r.id)||typeof r.gene!=='string'||typeof r.cellLabel!=='string'||!r.cellLabel.trim()||typeof r.id!=='string'||(r.loc&&!Object.hasOwn(terms,r.loc)))throw Error('身份、字段或版本不一致。')
    if(seen.has(r.id))continue
    const ok=Object.entries(categories).every(([k,v])=>v.includes(r[k]))
    if(!ok||Object.values(r).some(x=>x!=null&&!(typeof x==='string'&&x.length<=400||Number.isFinite(x))))throw Error('记录字段无效。')
    for(const [key,,type] of details)if(type&&r[key]!=null&&r[key]!==''&&(!Number.isFinite(r[key])||r[key]<(type==='count'?1:0)||r[key]>(type==='pct'?100:99999)||type==='count'&&!Number.isInteger(r[key])))throw Error('比例或重复数超出允许范围。')
    const actual=(await get(r.gene)).g
    if(r.imageKey){
     const as=actual.assays.find(v=>v.ab===r.ab&&v.cell===r.cell&&v.images.some(t=>t.key===r.imageKey))
     if(!as||![r.x,r.y].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('图像或坐标不匹配。')
     r.imageUrl=as.images.find(t=>t.key===r.imageKey).url
    }
    r.symbol=actual.name;seen.add(r.id);result.push(r)
   }
   saveNotes(old=>[...old,...result]);notify('导入 '+result.length+' 条记录，已有记录已跳过。')
  }catch(e){issue(e instanceof SyntaxError?'无法读取 JSON。':e.message)}
 }
 return <div className="cl-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className="cl-dialog" role="dialog" aria-modal="true" aria-label="本地记录" tabIndex={-1} ref={dlg}>
  <div className="cl-row"><h2>本地记录</h2><Btn icon="close" title="关闭记录" onClick={close}/></div>
  <Info>这些记录留在浏览器当前会话，不发送给模型。刷新或关闭前请导出 JSON 文件以便恢复。同一批次、同一抗体及相同曝光条件下才可讨论半定量强度。</Info>
  <div className="cl-wrap">
   {a&&<Btn icon="plus" kind="primary" onClick={()=>edit(true)}>记录 {a.g.name} / {line.get(s.cid)?.name}</Btn>}
   <Btn onClick={()=>pick.current.click()}>导入 JSON</Btn><input hidden ref={pick} type="file" accept=".json" onChange={e=>{const f=e.target.files[0];e.target.value='';if(f)load(f)}}/>
   {['json','csv','tsv'].map(f=><Btn key={f} disabled={!notes.length} onClick={()=>saveRows('蛋白在哪里-local-'+meta.version,notes,f)}>导出 {f.toUpperCase()}</Btn>)}
  </div>
  {error&&<p role="alert">{error}</p>}
  {editing&&a&&<NewNote a={a} close={()=>edit(false)}/>}
  <NoteTable edit/>
 </div></div>
}
