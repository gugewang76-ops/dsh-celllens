import React,{useState} from 'react'
import {useApp,useLoad,Btn,Tag,Terms,Info,Section,Loading,Empty,Select,Pairs,Pager,CellLink,GeneLink,Ext,Picker,pretty,saveRows} from './shared.jsx'
import {Icon} from './brand.jsx'
import {NoteTable} from './notes.jsx'
import {cellURL,cellRow,fmt,normalize,statusZh,reason,unique,proteinURL} from '../src/analysis.js'
function GeneCards({options,cell,queryId}){
 const {request,goTo,addGene,s}=useApp()
 const [page,set]=useState(0)
 const load=useLoad(JSON.stringify([options,page]),signal=>request({op:'browse',...options,start:page*12,limit:12},signal))
 const result=load.value
 if(!result)return <Loading state={load}/>
 if(!result.total)return <Empty>{cell?'这里还没有匹配的图像记录。':'该组合没有匹配的定位注释。'}</Empty>
 return <>
 <div className="cl-geneCards">
 {result.results.map(g=><article key={g.id}>
  <div className="cl-row"><GeneLink g={g}/><Btn kind="icon" title={'比较 '+g.name} icon={s.board.genes.includes(g.id)?'check':'plus'} onClick={()=>addGene(g)}/></div>
  <p title={g.desc}>{g.desc}</p>
  <Terms items={g.main.slice(0,2)} empty="未标主要定位"/>
  <div className="cl-row"><small>{g.reliability||'暂无标签'}</small>
  {g.images?<Btn kind="text" icon="photo" onClick={()=>goTo({page:0,gid:g.id,tab:2,view:cell?{cell}:null})}>{cell?'查看本株':g.images+' 株'}</Btn>:<small>无图</small>}</div>
 </article>)}
 </div>
 <Pager n={result.total} size={12} page={page} set={set}/>
 </>
}
export function LinePage({c,a}){
 const {meta,cells,addCell,goTo,patch,s,terms,setBoard,openNotes}=useApp()
 const [group,type]=useState(''),[q,search]=useState('')
 const {g}=a,r=a.byId.get(c.id)
 const attr=group||(c.lineage?'lineage':c.tissue?'tissue':'disease')
 const similar=c[attr]?cells.filter(v=>v.id!==c.id&&v[attr]===c[attr]).sort((x,y)=>Number(y.disease===c.disease)-Number(x.disease===c.disease)||y.icc-x.icc||x.name.localeCompare(y.name)):[]
 const choose=()=>goTo({page:3,board:{...s.board,genes:unique([g.id,...s.board.genes]).slice(0,10),selected:[c.id,...similar.slice(0,9).map(v=>v.id)],focus:g.id,order:g.id,all:false,asc:false,f:{}}})
 return <div>
  <div className="cl-identity"><div><div className="cl-wrap"><h1>{c.name}</h1><Tag>{c.category||'人细胞系'}</Tag></div>
   <div className="cl-subline"><Ext href={cellURL(c)}>{c.cv?'RRID:'+c.cv:'无 CVCL 编号'}</Ext>{c.sid&&<Ext href={'https://cellmodelpassports.sanger.ac.uk/passports/'+c.sid}>{c.sid}</Ext>}<span>{pretty(c.tissue)} · {pretty(c.disease)}</span>{!c.cv&&<b>{c.id}</b>}</div>
  </div><div className="cl-wrap"><Btn icon="download" onClick={()=>saveRows(c.name+'-metadata',[cellRow(c,meta.version)],'json')}>元数据</Btn><Btn kind="primary" icon="compare" onClick={()=>addCell(c,true)}>加入比较</Btn></div></div>
  {!c.cv&&<Info tone="amber">此条目没有唯一 CVCL。保留数据源内部编号，同名记录不会自动跨库合并。</Info>}
  {c.alerts?.map((x,i)=><Info key={i} tone="amber">{x}</Info>)}
  <div className="cl-counts">{[[c.rna,'RNA 有值基因'],[c.ms,'质谱有值基因'],[c.icc,'ICC/IF 蛋白'],[c.images,'视野记录']].map(([n,v])=><div key={v}><strong>{n?n.toLocaleString():'无数据'}</strong><span>{v}</span></div>)}</div>
  <Section title={g.name+' 在 '+c.name+' 中的证据'} extra={<Picker kind="gene" compact placeholder="切换蛋白" onPick={v=>patch({gid:v.id,view:null})}/>}>
   <div className="cl-cellsum"><div><small>RNA · nTPM</small><b>{fmt(r.n)}</b><small>{statusZh[r.status]}{r.rank?' · P'+fmt(r.rank.pct):''}</small></div>
   <div><small>质谱 · 相对强度</small><b>{fmt(r.m,3)}</b><small>{g.msAccession||'未配对'} · z {fmt(r.z,2)}</small></div>
   <div><small>该细胞系的定位</small><Terms items={r.loc} empty={r.assays.length?'未标定位':'没有数据'}/><small>{r.assays.length+' 条记录'}</small></div>
   <div><GeneLink g={g}>蛋白主页 →</GeneLink>{r.imageCount>0&&<Btn icon="photo" onClick={()=>goTo({page:0,gid:g.id,tab:2,view:{cell:c.id}})}>查看 {r.imageCount} 个视野</Btn>}</div></div>
   {r.conflict&&<Info tone="amber">{r.conflict}</Info>}
  </Section>
  <div className="cl-two">
  <Section title="身份与来源"><Pairs items={[[ '标准名称',c.canonical||c.name],['同义词',c.aliases.join('、')],['Cellosaurus ID',<Ext href={cellURL(c)}>{c.cv||'未提供'}</Ext>],['组织来源',c.tissue?pretty(c.tissue)+(c.tissueSource?' · '+c.tissueSource:''):null],['细胞谱系',c.lineage],['疾病类型',pretty(c.disease)],['亚型',c.subtype||c.refDisease?.join('、')],['取样部位',pretty(c.site)],['取样状态',pretty(c.origin)],['性别 / 年龄',pretty(c.sex)+' / '+(c.age??'未提供')],['档案性别 / 年龄',pretty(c.sexRef)+' / '+(c.ageRef??'未提供')]]}/>
  </Section>
  <Section title="质控与培养" extra={<Btn kind="text" onClick={openNotes}>补充记录</Btn>}>
   <Pairs items={[[ '历史编号',c.historicalCv?.join('、')],['档案 STR',c.strRef?'有公开参考谱':'未收录参考谱'],['本批次 STR','未提供鉴定结论'],['支原体检测','未提供批次报告'],['保藏机构索引',c.referenceBanks?.join('、')],['培养特性',c.growth],['培养条件 / 传代',null],['分化状态 / 汇合度',null]]}/>
   <Info>身份档案不能证明手中样本的批次、来源或质控合格。取样部位与组织起源分别展示。</Info>
  </Section>
  </div>
  <NoteTable cell={c.id}/>
  <Section title="相似细胞系" extra={<Select empty={false} label="比较依据" options={['lineage','tissue','disease','site']} value={attr} onChange={type}/>}>
   {similar.length?<><div className="cl-wrap">{similar.slice(0,12).map(x=><CellLink key={x.id} c={x}/>)}</div><div className="cl-row"><p>按{pretty(attr)}相同匹配 {similar.length} 株，优先同病种和有 ICC 记录的细胞系。</p><Btn icon="compare" onClick={choose}>比较当前与前 {Math.min(9,similar.length)} 株</Btn></div></>:<p>该字段缺少可用的同组细胞系。</p>}
  </Section>
  <Section title="有图像的蛋白" extra={<input type="search" placeholder="在本株内搜索" aria-label="在本株内搜索" value={q} onChange={e=>search(e.target.value.slice(0,90))}/>}>
   <GeneCards key={q+c.id} cell={c.id} options={{cell:c.id,q}}/>
  </Section>
 </div>
}
const families=[
 ['细胞核','Nucleoplasm|Nucleoli|Nucleoli rim|Nucleoli fibrillar center|Nuclear membrane|Nuclear speckles|Nuclear bodies'],
 ['细胞器','Mitochondria|Endoplasmic reticulum|Golgi apparatus|Lysosomes|Endosomes|Peroxisomes|Vesicles|Lipid droplets'],
 ['细胞质与膜','Cytosol|Plasma membrane|Cell Junctions|Cytoplasmic bodies|Aggresome|Rods & Rings|Focal adhesion sites'],
 ['细胞骨架与分裂','Actin filaments|Intermediate filaments|Microtubules|Microtubule ends|Centrosome|Centriolar satellite|Mitotic spindle|Mitotic chromosome|Kinetochore|Midbody|Midbody ring|Cytokinetic bridge|Cleavage furrow']
]
export function LocationPage(){
 const {s,patch,terms}=useApp()
 const [q,search]=useState(''),[opts,set]=useState({})
 const term=terms[s.term]?s.term:'Mitochondria',t=terms[term]
 const groups=families.map(([k,v])=>[k,v.split('|')])
 groups.push(['其他结构',Object.keys(terms).filter(v=>!groups.some(([,arr])=>arr.includes(v)))])
 const options={...opts,term}
 return <>
 <div className="cl-identity"><div><h1>定位浏览</h1><div className="cl-subline">依照 HPA 定位词表及 Gene Ontology 标识浏览。计数按蛋白去重。</div></div>
 <input type="search" value={q} aria-label="搜索定位词" placeholder="中文、英文或 GO 编号" onChange={e=>search(e.target.value)}/></div>
 <div className="cl-explorer">
  <aside>{groups.map(([title,keys])=>{
   const rows=keys.filter(k=>terms[k]&&normalize([k,terms[k].zh,terms[k].go,title,k==='Plasma membrane'?'细胞膜':''].join(' ')).includes(normalize(q)))
   return rows.length?<div key={title}><h3>{title}</h3>{rows.map(k=><button key={k} aria-pressed={term===k} onClick={()=>{patch({term:k});set({})}}><span>{terms[k].zh}</span><small>{terms[k].count.toLocaleString()}</small></button>)}</div>:null
  })}<p className="cl-emptyTerms">没有匹配的定位词</p></aside>
  <section className="cl-box">
  <div className="cl-row"><div><h2>{t.zh} <span className="cl-muted">{term}</span></h2>{t.go&&<Ext href={'https://www.ebi.ac.uk/QuickGO/term/'+t.go}>{t.go}</Ext>}</div><Tag>{t.count.toLocaleString()} 个蛋白</Tag></div>
  <div className="cl-fields">
   <Select label="定位类型" options={[[ 'main','主要定位'],['extra','附加定位']]} value={opts.role} onChange={role=>set({...opts,role})}/>
   <Select label="总体定位可靠性" options={['Enhanced','Supported','Approved','Uncertain']} value={opts.reliability} onChange={reliability=>set({...opts,reliability})}/>
   <label className="cl-field"><span>基因筛选</span><input type="search" placeholder="基因或别名" value={opts.q||''} onChange={e=>set({...opts,q:e.target.value.slice(0,95)})}/></label>
   <label><input type="checkbox" checked={!!opts.hasImage} onChange={e=>set({...opts,hasImage:e.target.checked})}/> 仅有图蛋白</label>
  </div>
  <p>总体定位来自蛋白级注释。点击图像可核对具体细胞系，部分视野可能观察到不同位置。</p>
  <GeneCards key={JSON.stringify(options)} options={options}/>
  </section>
 </div>
 </>
}
