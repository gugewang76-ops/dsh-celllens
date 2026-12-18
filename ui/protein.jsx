import {fieldRow} from './hpa.js'
import React,{useState,useMemo} from 'react'
import {present,fmt,state,unique,sorted,passes,proteinURL,flatRow,locationRows,cellRow,reason,agreement,condZh} from '../src/analysis.js'
import {useApp,Btn,Ext,Tag,Terms,Info,Section,CellLink,Pairs,Select,Filters,CellQuant,Pager,Exports,Empty,tabs,pretty,saveRows} from './shared.jsx'
import {Icon} from './brand.jsx'
import {Viewer,HeroImage,imageItems} from './viewer.jsx'
import {NoteTable} from './notes.jsx'
import {Report} from './report.jsx'

const number=n=>n.toLocaleString('zh-CN')
function Distribution({a,k='n'}){
 const mass=k==='m',xs=(mass?a.ms:a.rs).sorted
 const {meta}=useApp()
 if(!xs.length){
  const compact=meta.panel==='compact'
  return <div className="cl-noDist"><Icon i="info" s={18}/><div>
   <span>{compact&&mass?'精简库未收录质谱量值':'本库缺少该蛋白的'+(mass?'质谱':' RNA ')+'读数'}</span>
   <small>{compact&&mass?'扩展库提供部分蛋白的实测丰度':'缺测不能判断是否表达'}</small>
  </div></div>
 }
 const f=x=>mass?x:Math.log2(1+x),rev=x=>mass?x:Math.pow(2,x)-1
 const min=f(xs[0]),max=f(xs.at(-1)),step=(max-min||1)/30
 const h=Array(30).fill(0)
 for(const x of xs)h[Math.min(29,Math.floor((f(x)-min)/step))]++
 const peak=Math.max(...h)
 return <div className="cl-dist" title={mass?'质谱相对强度直方图':'RNA 分布 · 横轴按 log₂(1 + nTPM) 等距分箱'}>
  <div role="img" aria-label={(mass?'质谱':'RNA')+'分布，'+xs.length+'株，范围 '+fmt(xs[0])+' 至 '+fmt(xs.at(-1))}>{h.map((v,i)=><i key={i} className={mass?'mass':f(1)>min+(i+1)*step?'nd':''} style={{height:v?Math.max(v/peak*100,4)+'%':0}} title={fmt(rev(min+i*step))+'–'+fmt(rev(min+(i+1)*step))+' · '+v+' 株'}/>)}</div>
  <small><span>{fmt(xs[0])}</span><span>{mass?'MS 相对强度':'nTPM · 对数分箱'}</span><span>{fmt(xs.at(-1))}</span></small>
 </div>
}
function Hero({a}){
 const {s,goTo,showTab,addGene,meta,compose}=useApp()
 const {g,controls,rs}=a
 const pos=controls.pos[0],low=controls.low[0]
 const rate=rs.n?a.detected.length/rs.n*100:null
 const icon=unique(g.assays.map(a=>a.condition))
 const row=(label,rows)=><div><small>{label}</small>{rows[0]?<span><CellLink c={rows[0].c}/> <b>{fmt(rows[0].n)}</b>{rows[0].rank.ties>1&&<small> 等 {rows[0].rank.ties} 株</small>}</span>:<span>—</span>}</div>
 return <>
 <div className="cl-identity">
  <div><div className="cl-wrap"><h1>{g.name}</h1><Tag tone="neutral">人类</Tag>{g.reliability&&<Tag>定位 · {g.reliability}</Tag>}</div>
  <div className="cl-subline">{g.desc} <Ext href={proteinURL(g)}>{g.id}</Ext>{g.uni.slice(0,3).map(u=><Ext key={u} href={'https://www.uniprot.org/uniprotkb/'+u}>{u}</Ext>)}</div>
  </div>
  <div className="cl-wrap cl-actions">
   {compose&&<Btn icon="chat" title="在 DSH 中创建待发送草稿" onClick={()=>compose('请使用 celllens 技能和 celllens_profile 查询 '+g.id+'（'+g.name+'）的细胞系表达与定位，区分缺测、未检出和证据差异，附版本及原始来源。')}>问 DSH</Btn>}
   <Report analyses={[a]} rows={a.rows} />
   <Btn kind="primary" icon="compare" onClick={()=>addGene(g,true)}>{s.board.genes.includes(g.id)?'进入比较':'加入比较'}</Btn>
  </div>
 </div>
 <div className="cl-hero">
  <div className="cl-heroText">
   <div className="cl-number">
    <div>
     <div className="cl-kicker"><span className="cl-point"/>RNA 检出细胞系</div>
     <div className="cl-count">{rs.n?<><strong>{number(a.detected.length)}</strong><span> / {number(rs.n)} 株</span></>:<b>本版无测量值</b>}</div>
     <small>阈值 ≥ 1 nTPM {rate!==null&&<span className="cl-rateText"><span> · </span>检出率 {fmt(rate)}%</span>}</small>
    </div>
    {rate!==null&&<div className="cl-rate" style={{'--fraction':rate+'%'}}><b>{fmt(rate)}%</b><small>检出率</small></div>}
    <div className="cl-extremes">{row('最高',a.highest)}{row('最低',a.lowest)}<small>单位 nTPM</small></div>
   </div>
   <div className="cl-rows">
    <div><label>主要定位</label><Terms items={g.main} empty="暂无总体定位"/></div>
    <div><label>附加定位</label><span className="cl-wrap"><Terms items={g.extra.slice(0,3)} minor empty="暂无附加注释"/>{g.extra.length>3&&<Btn kind="text" onClick={()=>showTab(1)}>+{g.extra.length-3}</Btn>}</span></div>
    <div><label>RNA / 质谱</label><span>{agreement(a)} {a.rho!=null&&<b>ρ = {fmt(a.rho,2)}</b>}<span className="cl-muted"> · {a.pairs} 株配对</span></span></div>
    <div><label>周期与条件</label><span>{g.cycle?.length?<Btn kind="text" onClick={()=>showTab(1)}>有周期注释</Btn>:'周期依赖未报告'} · {icon.length>1?'跨类别待核':'条件依赖未知'}</span></div>
   </div>
  </div>
  <HeroImage a={a}/>
 </div>
 <div className="cl-controls">
  <div><span className="cl-point"/>ICC 阳性候选 {pos?<CellLink c={pos.c}/>:<b>依据不足</b>}</div>
  <div><span className="cl-point low"/>低 RNA 候选 {low?<CellLink c={low.c}/>:<b>依据不足</b>}<small>未证实阴性</small></div>
  <Btn kind="text" onClick={()=>showTab(5)}>查看依据 <Icon i="more" s={14}/></Btn>
 </div>
 <div className="cl-sourceLine"><span>HPA v26.0 · 蛋白总体定位 · {meta.built} 整理</span><span>质谱 {a.ms.n} 株 · ICC {g.assays.length} 条 · {a.totalAbs.length} 种抗体 · {a.images} 个视野</span><Ext href={proteinURL(g)+'/subcellular'}>Human Protein Atlas</Ext></div>
 </>
}
export function Protein({a}){
 const {s,tabsEl,showTab}=useApp()
 return <div key={a.g.id}>
  <Hero a={a}/>
  <div className="cl-tabs" ref={tabsEl}>{tabs.map((t,i)=><button key={t} aria-current={s.tab===i?'page':undefined} onClick={()=>showTab(i)}>{t}</button>)}</div>
  {[<Profile a={a}/>,<Locations a={a}/>,<Viewer a={a}/>,<Profile a={a} lines/>,<Antibodies a={a}/>,<Evidence a={a}/>,<Downloads a={a}/>][s.tab]}
 </div>
}
function Profile({a,lines=false}){
 const {meta,showTab,s,addCell,terms}=useApp()
 const [f,filter]=useState({}),[axis,sort]=useState('n'),[asc,up]=useState(false),[page,step]=useState(0),[group,groupBy]=useState(''),[heat,switchHeat]=useState(true)
 const reset=fn=>v=>{step(0);fn(v)}
 const rows=useMemo(()=>sorted(a.rows.filter(r=>passes(r,f)),axis,asc),[f,a,axis,asc])
 const byGroup=group?Object.entries(Object.groupBy(rows,r=>r.c[group]||'未提供')).sort((a,b)=>b[1].length-a[1].length):[]
 const head=(k,label)=><th aria-sort={axis===k?(asc?'ascending':'descending'):'none'}><button onClick={()=>{up(k===axis?!asc:k==='rank'||k==='name');sort(k);step(0)}}>{label} {axis===k?(asc?'↑':'↓'):<Icon i="sort" s={13}/>}</button></th>
 return <>
 {!lines&&<div className="cl-miniGrid">
  <section><div className="cl-row"><b>RNA 分布</b><small>{a.rs.n} 株</small></div><Distribution a={a}/></section>
  <section><div className="cl-row"><b>质谱分布</b><small>{a.ms.n} 株</small></div><Distribution a={a} k="m"/></section>
  <section><b>细胞系特异性</b><div className="cl-stat">{pretty(a.g.specificity)}</div><small>HPA 癌种分组 · {a.g.specificIn?.join('、')||pretty(a.g.distribution)}</small><div><small title="按有 RNA 的细胞系计算。少于 25% 为少数，达到 75% 为广泛。">单株检出范围 · {a.coverage}</small></div></section>
 </div>}
 <Section title={(lines?'细胞系清单':'表达矩阵')+' · '+number(rows.length)+' 株'} extra={<div className="cl-wrap">
  {!lines&&<Btn aria-pressed={heat} onClick={()=>switchHeat(!heat)}>热图</Btn>}
  <Btn icon="download" disabled={!rows.length} onClick={()=>saveRows(a.g.name+'-'+(lines?'cells':'expression')+'-'+meta.version,rows.map(r=>lines?cellRow(r.c,meta.version):flatRow(r,a.g,meta.version)))}>导出 TSV</Btn>
 </div>}>
 <Filters value={f} set={reset(filter)} analysis={a} open={false}/>
 <div className="cl-row cl-toolbar">
  <div className="cl-wrap"><Select label="分组" value={group} options={['tissue','lineage','disease','site','sex']} off="不分组" onChange={reset(groupBy)}/></div>
  <small>1 nTPM 为检出阈值 · 排名按全库有读数的细胞系计算</small>
 </div>
 {byGroup.length>0&&<div className="cl-group"><div className="cl-row"><b>{pretty(group)}分组</b><small>组名 · RNA 检出 / 有值 · 质谱有值</small></div><div>{byGroup.map(([k,rs])=><button key={k} title="按该组筛选" onClick={()=>{if(k!=='未提供')reset(filter)({...f,[group]:k})}}><b>{pretty(k)}</b><span>{rs.filter(r=>r.status==='detected').length}/{rs.filter(r=>r.n!=null).length} · {rs.filter(r=>r.m!=null).length}</span></button>)}</div></div>}
 {rows.length?<><div className="cl-table"><table>
  <thead><tr>{head('name','细胞系')}{lines?<><th>RRID</th><th>组织 / 取样部位</th><th>疾病</th><th>性别</th></>:<>{head('rank','排名')}{head('n','nTPM')}{head('t','TPM')}{head('pct','百分位')}{head('m','质谱')}</>}
  <th>ICC/IF 定位</th>{head('images','图像')}<th>比较</th></tr></thead>
  <tbody>{rows.slice(page*15,page*15+15).map(r=><tr key={r.c.id}>
   <td><CellLink c={r.c}/>{r.conflict&&<span className="cl-flag" title={r.conflict}>需复核</span>}</td>
   {lines?<><td>{r.c.cv?'RRID:'+r.c.cv:'未提供'}</td><td>{pretty(r.c.tissue)} / {pretty(r.c.site)}</td><td>{pretty(r.c.disease)}</td><td>{pretty(r.c.sex)}</td></>:<>
    <td title={r.rank?.ties>1?r.rank.ties+' 株并列':''}>{r.rank?.rank??'—'}</td>
    <td><CellQuant r={r} heat={heat}/></td><td><CellQuant r={r} k="t"/></td><td>{r.rank?'P'+fmt(r.rank.pct):'—'}</td><td><CellQuant r={r} k="m" heat={heat}/></td></>}
   <td>{r.assays.length?<span title={r.loc.join(' · ')}>{r.loc.map(t=>terms[t]?.zh||t).join('、')||'无定位注释'}</span>:<small>无数据</small>}</td>
   <td>{r.imageCount?<Btn kind="text" icon="photo" onClick={()=>showTab(2,{cell:r.c.id})}>{r.imageCount}</Btn>:'—'}</td>
   <td><Btn icon={s.board.selected.includes(r.c.id)?'check':'plus'} kind="icon" title={'加入比较 '+r.c.name} onClick={()=>addCell(r.c)}/></td>
  </tr>)}</tbody></table></div><Pager n={rows.length} page={page} set={step}/></>:<Empty clear={()=>reset(filter)({})}>没有符合全部条件的细胞系。</Empty>}
 {!lines&&<Info>热图由浅到深分别表示同一蛋白的 RNA 和质谱百分位。低于阈值仍保留原读数。灰格表示缺测。质谱为相对量，同列内比较。{a.g.msIssue||''}</Info>}
 </Section>
 </>
}
function Locations({a}){
 const {s,line,showTab,terms,meta}=useApp()
 const {g}=a
 return <>
 <div className="cl-two">
  <Section title="HPA 总体定位"><Pairs items={[[ '主要位置',<Terms items={g.main} go/>],['附加位置',<Terms items={g.extra} go minor/>],['定位可靠性',g.reliability],['单细胞空间变化',<Terms items={g.variation} empty="未报告"/>],['单细胞强度变化',<Terms items={g.intensityVar} empty="未报告"/>]]}/><details><summary>按部位查看证据等级</summary>{Object.keys(g.levels||{}).length?<Pairs items={Object.entries(g.levels).map(([level,locs])=>[level,<Terms items={locs}/>])}/>:<small>尚无分级记录</small>}</details></Section>
  <Section title="周期和条件"><Pairs items={[[ '细胞周期',g.cycle?.join('、')||'未报告依赖性'],['实验类别',unique(g.assays.map(a=>condZh[a.condition])).join('、')],['条件依赖','缺少配对条件，尚不能判断'],['预测结果',g.predicted||g.predLoc?<span><Tag tone="warning">预测</Tag> {g.predicted||g.predLoc}</span>:'未提供']]}/></Section>
 </div>
 <Info>HPA 总体定位可能包括其他人类细胞，具体细胞系请核对下表。单细胞变化只表示存在异质性，不能推断它发生在多少细胞中。分泌、低丰度或表位遮蔽均可能使染色减弱，需结合其他证据判断。</Info>
 <Section title="按细胞系查看实际观察" extra={<Btn icon="download" onClick={()=>saveRows(g.name+'-locations',locationRows(g,meta.version))}>导出 TSV</Btn>}>
 {g.assays.length?<div className="cl-table"><table><thead><tr><th>细胞系</th><th>抗体</th><th>观察到的定位</th><th>异质性注释</th><th>类别</th><th>视野</th></tr></thead>
 <tbody>{g.assays.map((v,i)=><tr key={i}><td><CellLink c={line.get(v.cell)}/></td><td>{v.ab}</td><td><Terms items={unique(v.locs.map(l=>l.term))} empty="未标定位"/>{v.sourceLocations&&<details><summary>{v.sourceLocations.length} 套原注释共用视野</summary>{v.sourceLocations.map((ls,j)=><div key={j}><Terms items={ls.map(l=>l.term)} empty="未标定位"/></div>)}</details>}</td><td>{v.locs.filter(u=>u.intensity||u.spatial).map(l=>[terms[l.term]?.zh||l.term,l.intensity?'强度':'',l.spatial?'空间':''].filter(Boolean).join(' · ')).join('、')||'未报告'}</td><td>{pretty(v.condition)}</td><td><Btn kind="text" disabled={!v.images.length} onClick={()=>showTab(2,{ab:v.ab,cell:v.cell,condition:v.condition})}>{v.images.length} 张</Btn></td></tr>)}</tbody>
 </table></div>:<Empty>该蛋白没有已收录的人细胞系 ICC 记录。</Empty>}
 <p className="cl-muted">本版公开表未逐视野报告染色强度、阳性比例、精确细胞周期阶段或配对条件。可以用「本地记录」补充自己的观察。</p>
 </Section>
 <NoteTable gene={g.id}/>
 </>
}

function Antibodies({a}){
 const {showTab}=useApp()
 const g=a.g
 return <>
 <Section title="抗体与 ICC/IF 验证" extra={<Ext href={proteinURL(g)+'/antibody'}>HPA 抗体页</Ext>}>
 <Info>同一靶点的多个编号只表示多种抗体。独立表位、敲低、敲除、阻断及正交验证须有具体方法记录。本表保留 HPA 原始验证标签，不推断验证方法。</Info>
 {a.totalAbs.length?<div className="cl-table"><table><thead><tr><th>抗体编号</th><th>抗体 RRID</th><th>类型</th><th>ICC/IF 标签</th><th>Western blot</th><th>细胞系</th><th>首次发布</th><th>图像</th></tr></thead><tbody>
 {a.totalAbs.map(ab=>{
  const records=g.assays.filter(x=>x.ab===ab),v=records[0]
  return <tr key={ab}><td><b>{ab}</b>{v.targets>1&&<span className="cl-flag">多靶标</span>}</td><td>{v.rrid||'未提供'}</td><td>{v.clonality==='pAb'?'多克隆':v.clonality==='mAb'?'单克隆':v.clonality||'未提供'}</td><td>{unique(records.map(x=>x.validation)).join(' / ')||'未提供'}</td><td>{v.westernBlot?<details><summary>{v.westernBlot.validation}</summary><p>{v.westernBlot.description||'未附说明'}</p></details>:'未提供'}</td><td>{unique(records.map(x=>x.cellName)).join('、')}</td><td>{v.releaseDate||'未提供'}</td><td><Btn kind="text" onClick={()=>showTab(2,{ab})}>查看 {records.reduce((n,x)=>n+x.images.length,0)} 张</Btn></td></tr>
 })}</tbody></table></div>:<Empty>没有人细胞系抗体实验记录。</Empty>}
 </Section>
 <p>Western blot 是同编号抗体的另一种方法，展开可看 HPA 原始判读。不能据此确认某个 ICC 视野的特异性。</p>
 {g.reagents?.some(r=>!a.totalAbs.includes(r.id))&&<details className="cl-box"><summary>该靶标的其他 HPA 抗体 · 无本库人细胞系 ICC 记录</summary>
 {g.reagents.filter(r=>!a.totalAbs.includes(r.id)).map(r=><p key={r.id}><b>{r.id}</b>　{r.rrid||'RRID 未提供'}　{r.targets>1?'对应 '+r.targets+' 个基因':''}</p>)}</details>}
 <Section title="克隆检索索引" extra={<Tag tone="neutral">独立来源</Tag>}>
 {g.clones?.length?g.clones.map(v=><div className="cl-export" key={v.clone}><div><strong>{v.clone}</strong> · {v.vendor} {v.catalog?'#'+v.catalog:''}<p>{v.family||'该克隆用于靶标检索，不能替代上表抗体的实验记录。'}</p></div><Ext href={v.url}>厂商资料</Ext></div>):<p>本版的人工克隆索引尚未覆盖该蛋白。可用上表的抗体编号或抗体 RRID 检索。</p>}
 </Section>
 </>
}
export function ControlList({a,selected=null}){
 const {line,terms,addCell,s}=useApp()
 const {controls}=a
 function section(title,arr,rule){
  const rows=(selected?arr.filter(r=>selected.has(r.c.id)):arr).slice(0,4)
  return <div className="cl-controlItem"><div><h3>{title}</h3><p>{rule}</p></div>
   {rows.length?<div className="cl-controlRows">{rows.map(r=><div key={r.c.id}><div><CellLink c={r.c}/> <b>{fmt(r.n)} nTPM</b> <small>{r.qualified.length?unique(r.qualified.map(a=>a.ab)).join(' / '):''}</small></div><small>{reason(r)}{r.loc.length?' · '+r.loc.map(t=>terms[t]?.zh||t).join('、'):''}</small><Btn kind="icon" icon={s.board.selected.includes(r.c.id)?'check':'plus'} title={'加入比较 '+r.c.name} onClick={()=>addCell(r.c)}/></div>)}</div>:<small>当前范围依据不足</small>}
  </div>
 }
 return <Section title={a.g.name+' 对照与选型依据'}>
  {section('ICC/IF 阳性候选',controls.pos,'RNA 达阈值，有单靶标定位图及 Supported / Enhanced 标签，排除明显差异。')}
  {section('低表达对照候选',controls.low,'RNA 低于阈值，库中未见质谱定量或定位信号。缺少证据，不能认定为阴性。')}
  {section('抗体交叉核对',controls.validation,'同一细胞系有两个以上满足条件的抗体编号。请另核对独立表位与实验条件。')}
  <Info>候选均排除缺少 CVCL 或有身份档案提示的细胞系。低 RNA 需另行核验蛋白表达。高低背景只用于评估敲除或过表达问题中的基线差异，无法据此确定可编辑性、细胞耐受性或实验结果。</Info>
  <details><summary>高 RNA 且有质谱定量的候选背景</summary>{controls.reference.filter(r=>!selected||selected.has(r.c.id)).slice(0,5).map(r=><p key={r.c.id}><CellLink c={r.c}/> · {fmt(r.n)} nTPM · MS {fmt(r.m,3)} · {reason(r)}</p>)}<small>仅列 RNA 前四分位、存在质谱定量且没有明显差异的记录。</small></details>
 </Section>
}
function Evidence({a}){
 const {meta,showTab}=useApp()
 const {g}=a
 return <>
 <Section title="可追溯证据" extra={<Btn kind="text" onClick={()=>showTab(6)}>下载与引用 →</Btn>}>
 <div className="cl-audit">
 <details open><summary>RNA 与蛋白的一致性 · {agreement(a)}</summary>
 <p>按细胞身份配对 {a.pairs} 株。Spearman ρ 为 {fmt(a.rho,3)}。仅在至少 3 对且两侧有变异时计算，|ρ| 达 0.5 作为趋势描述界限。该描述没有经过显著性检验，样本可能来自不同批次。</p>
 <p>RNA 按 nTPM ≥ 1 计为检出。质谱空值没有提供检出限，不能反推缺失原因。定量 {a.ms.n} 株。{g.msIssue||''}</p>
 </details>
 <details open><summary>需要复核的差异 · {a.conflicts.length} 株</summary>
 {a.conflicts.length?<><div className="cl-table"><table><thead><tr><th>细胞系</th><th>nTPM</th><th>质谱</th><th>复核原因</th></tr></thead><tbody>
 {a.conflicts.slice(0,6).map(r=><tr key={r.c.id}><td><CellLink c={r.c}/></td><td>{fmt(r.n)}</td><td>{fmt(r.m,3)}</td><td>{r.conflict}</td></tr>)}</tbody></table></div>
 <Btn kind="text" onClick={()=>saveRows(g.name+'-review',a.conflicts.map(r=>flatRow(r,g,meta.version)))}>导出全部差异</Btn></>:<p>当前记录未触发差异规则。证据不足时也可能没有可比较的对象。</p>}</details>
 <details><summary>RNA 极值和并列情况</summary>
 {[[ '较高',a.highest],['较低',a.lowest]].map(([label,rows])=><div className="cl-wrap" key={label}><b>{label}</b>{rows.length?rows.map(r=><span key={r.c.id}><CellLink c={r.c}/> · {fmt(r.n)} nTPM {r.rank.ties>1?'（并列 '+r.rank.ties+' 株）':''}</span>):'没有数据'}</div>)}
 <p>各列最多三株。完整并列记录可在表达矩阵按 nTPM 排序查看。</p></details>
 <details><summary>样本、重复与方法</summary>
 <Pairs items={[[ '转录与质谱',a.rs.n+' 株有 RNA，'+a.ms.n+' 株有质谱。跨库按 CVCL 关联。'],['抗体与定位',a.totalAbs.length+' 个抗体编号，'+g.assays.length+' 个实验条目，'+a.images+' 个图像视野。'],['生物 / 技术重复','当前汇总表没有逐条计数。视野数不能用作重复数。'],['抗体验证','敲低、敲除、封闭、独立抗体及正交方法需逐项查验。'],['数据提供者','HPA、Cellosaurus'+(meta.panel==='full'?'、ProCan–DepMapSanger':'')],['整理版本',meta.version],['原始记录',<Ext href={proteinURL(g)+'.xml'}>HPA XML</Ext>]]}/>
 </details>
 </div>
 </Section>
 <ControlList a={a}/>
 <NoteTable gene={g.id}/>
 </>
}
export function Citations(){
 const {meta}=useApp()
 return <Section title="数据版本与引用" extra={<Tag tone="neutral">{meta.version}</Tag>}>
 {meta.sources.map(v=><div className="cl-export" key={v.doi}><span><b>{v.name}</b> · {v.version}<small>{v.cite} · <Ext href={'https://doi.org/'+v.doi}>{v.doi}</Ext></small></span><Ext href={v.url}>数据源</Ext></div>)}
 <p>整合日期 {meta.built}。当前范围包括 {number(meta.stats.genes)} 个基因和 {number(meta.stats.cells)} 株细胞。已收录 {number(meta.stats.rnaGenes||0)} 个基因的 RNA、{number(meta.stats.msGenes||0)} 个基因的质谱、{number(meta.stats.images||0)} 条蛋白与视野关联，涉及 {number(meta.stats.distinctImages||0)} 个不同的图像网址。</p>
 <Info>以上 DOI 指向来源论文。「蛋白在哪里」当前整理版本没有独立 DOI。引用图像时请标注 Human Protein Atlas、版本、条目和具体图像网址。公开表经字段筛选、标识对齐和中文显示处理。</Info>
 </Section>
}
function Downloads({a}){
 const {cells,meta}=useApp()
 const {g}=a
 const items=imageItems(g)
 const available={version:meta.version,protein:g.name,source:proteinURL(g),credit:'Human Protein Atlas',references:meta.sources,measurements:'Only source fields. No invented exposure or percentages.',assays:g.assays,fieldSources:items.map(item=>item.hpa)}
 return <>
 <Section title="下载当前蛋白" extra={<Report analyses={[a]} rows={a.rows}/>}>
 <Exports label="表达矩阵 · 保留缺测" name={g.name+'-expression'} rows={a.rows.map(r=>flatRow(r,g,meta.version))}/>
 <Exports label="定位注释与观察范围" name={g.name+'-locations'} rows={locationRows(g,meta.version)}/>
 <Exports label="细胞系身份与覆盖情况" name="cell-lines" rows={cells.map(c=>cellRow(c,meta.version))}/>
 <Exports label="显微图像来源与核验链接" name={g.name+'-image-sources'} rows={items.map(item=>fieldRow(item,meta.version)).filter(Boolean)}/>
 <div className="cl-export"><span><b>ICC/IF 视野和可用元数据</b><small>{items.length} 个视野 · 图像页可下载原文件</small></span><Btn onClick={()=>saveRows(g.name+'-assays',available,'json')}>JSON</Btn></div>
 <div className="cl-export"><span>版本清单与源文件校验值</span><Btn onClick={()=>saveRows('manifest-'+meta.version,meta,'json')}>JSON</Btn></div>
 <div className="cl-wrap"><Ext href={proteinURL(g)}>HPA 蛋白页</Ext><Ext href={proteinURL(g)+'.xml'}>HPA 原始 XML</Ext><Ext href="https://v26.proteinatlas.org/about/download">HPA v26 批量数据</Ext></div>
 </Section>
 <Citations/>
 </>
}
