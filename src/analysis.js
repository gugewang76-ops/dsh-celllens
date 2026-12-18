// This module is shared exactly by the DSH host, API, UI and tests.
export const threshold=1
export const validLevels=['Enhanced','Supported']
export const present=n=>typeof n==='number' && Number.isFinite(n)
export const unique=a=>[...new Set(a.filter(Boolean))]
export const fmt=(n,d=1)=>present(n)?n.toLocaleString('zh-CN',{maximumFractionDigits:d,minimumFractionDigits:0}):'无数据'
export const normalize=t=>String(t??'').normalize('NFKC').trim().toUpperCase().replace(/^RRID\s*:\s*/,'').replace(/^(ENSG\d{11})\.\d+$/,'$1').replace(/[\s\u00b7\-_/.‐‑–—]+/gu,'')
export const state=n=>!present(n)?'missing':n<threshold?'undetected':'detected'
export const statusZh={missing:'没有数据',undetected:'未检测到',detected:'已检测到'}
export const condZh={'human cell lines':'人细胞系','ciliated cell lines':'纤毛细胞系','iPSCs':'诱导多能干细胞'}
export const proteinURL=g=>'https://v26.proteinatlas.org/'+g.id
export const cellURL=c=>c.cv?'https://www.cellosaurus.org/'+c.cv:null
export const provenance=(g,meta)=>({dataVersion:meta.version,hpa:proteinURL(g),references:meta.sources.map(s=>s.doi)})
export const direction=(n,p)=>!present(n)?'missing':n<1?'nd':p>=75?'high':p<=25?'low':'middle'
export function rankStats(values){
 const v=values.filter(present).sort((a,b)=>a-b)
 const table=new Map()
 for(let i=0;i<v.length;){
  let j=i+1
  while(j<v.length&&v[j]===v[i])j++
  const pct=v.length===1?50:100*((i+j-1)/2)/(v.length-1)
  table.set(v[i],{rank:v.length-j+1,pct:Number(pct.toFixed(2)),ties:j-i})
  i=j
 }
 return {n:v.length,table,sorted:v}
}
export function spearman(pairs){
 if(pairs.length<3)return null
 const ranks=[0,1].map(k=>{
  const xs=pairs.map(p=>p[k]),tab=rankStats(xs).table
  return xs.map(x=>{const a=tab.get(x);return a.rank+(a.ties-1)/2-(xs.length+1)/2})
 })
 let s=0,x=0,y=0
 for(let i=0;i<pairs.length;i++){const a=ranks[0][i],b=ranks[1][i];s+=a*b;x+=a*a;y+=b*b}
 return x*y>0?Math.max(-1,Math.min(1,s/Math.sqrt(x*y))):null
}
export function coverage(n,total){
 if(!total)return '无 RNA 测量'
 if(!n)return '均低于阈值'
 if(n===total)return '全部检出'
 if(n===1)return '仅单株检出'
 return n/total<.25?'少数检出':n/total<.75?'部分检出':'广泛检出'
}
export const identityWarning=c=>c.alerts?.length>0||!c.cv
export function analyze(g,cells){
 const assayMap=new Map()
 for(const a of g.assays){
  if(!assayMap.has(a.cell))assayMap.set(a.cell,[])
  assayMap.get(a.cell).push(a)
 }
 const rs=rankStats(cells.map((_,i)=>g.rna?.[i]?.[0]))
 const ms=rankStats(cells.map((_,i)=>g.ms?.[i]?.[0]))
 const rows=cells.map((c,i)=>{
  const [n=null,t=null,p=null]=g.rna?.[i]??[],[m=null,z=null]=g.ms?.[i]??[]
  const rank=rs.table.get(n),mr=ms.table.get(m),assays=assayMap.get(c.id)??[]
  const loc=unique(assays.flatMap(a=>a.locs.map(v=>v.term)))
  const qualified=assays.filter(a=>validLevels.includes(a.validation)&&a.locs.length&&a.images.length&&a.targets===1)
  const hasSignal=loc.length>0
  const discordant=state(n)==='undetected'&&(hasSignal||present(m))
  const mismatched=rank&&mr&&((rank.pct>=75&&mr.pct<=25)||(rank.pct<=25&&mr.pct>=75))
  const conflict=discordant?'RNA 低于阈值，但存在蛋白证据':mismatched?'RNA 与质谱位于相反四分位':''
  return {c,i,n,t,p,m,z,rank,mr,assays,qualified,loc,hasSignal,conflict,status:state(n),level:direction(n,rank?.pct),imageCount:assays.reduce((s,a)=>s+a.images.length,0)}
 })
 const rnaRows=rows.filter(r=>present(r.n)).sort((a,b)=>b.n-a.n||a.c.name.localeCompare(b.c.name))
 const matched=rows.filter(r=>present(r.m)&&present(r.n))
 const rho=spearman(matched.map(r=>[r.n,r.m]))
 const detected=rnaRows.filter(r=>r.status==='detected')
 const withSignal=rows.filter(r=>r.hasSignal)
 const totalAbs=unique(g.assays.map(a=>a.ab))
 const images=rows.reduce((n,r)=>n+r.imageCount,0)
 return {g,rows,byId:new Map(rows.map(r=>[r.c.id,r])),rs,ms,rnaRows,detected,withSignal,totalAbs,images,rho,
  coverage:coverage(detected.length,rs.n),pairs:matched.length,conflicts:rows.filter(r=>r.conflict),controls:controls(rows),highest:rnaRows.slice(0,3),lowest:rnaRows.slice(-3).reverse()}
}
export function controls(rows){
 // Candidates use interpretable requirements. No calibrated score, no inferred knockout.
 const safe=rows.filter(r=>!identityWarning(r.c))
 const pos=safe.filter(r=>r.qualified.length&&r.status==='detected'&&!r.conflict)
  .sort((a,b)=>Number(present(b.m))-Number(present(a.m))||b.n-a.n)
 const low=safe.filter(r=>r.status==='undetected'&&!r.hasSignal&&!present(r.m))
  .sort((a,b)=>Number(!!b.imageCount)-Number(!!a.imageCount)||a.n-b.n||a.c.name.localeCompare(b.c.name))
 const validation=pos.filter(r=>unique(r.qualified.map(a=>a.ab)).length>1)
 const reference=safe.filter(r=>r.level==='high'&&present(r.m)&&!r.conflict).sort((a,b)=>b.n-a.n)
 return {pos,low,validation,reference}
}
export function passes(r,f={}){
 if(!r)return false
 if(f.tissue&&r.c.tissue!==f.tissue)return false
 if(f.site&&r.c.site!==f.site)return false
 if(f.disease&&r.c.disease!==f.disease)return false
 if(f.lineage&&r.c.lineage!==f.lineage)return false
 if(f.sex&&r.c.sex!==f.sex)return false
 if(f.level&&r.level!==f.level)return false
 if(f.modality==='rna'&&!present(r.n)||f.modality==='ms'&&!present(r.m)||f.modality==='icc'&&!r.assays.length||f.modality==='image'&&!r.imageCount||f.modality==='conflict'&&!r.conflict)return false
 if(f.location||f.validation||f.condition||f.ab){
  // This has to be the SAME record for all assay constraints.
  if(!r.assays.some(a=>(!f.location||a.locs.some(l=>l.term===f.location))&&
    (!f.validation||(f.validation==='qualified'?r.qualified.includes(a):a.validation===f.validation))&&
    (!f.condition||a.condition===f.condition)&&(!f.ab||a.ab===f.ab)))return false
 }
 const q=normalize(f.cellText)
 return !q||[r.c.name,r.c.id,r.c.canonical,...r.c.aliases,r.c.sid].some(x=>normalize(x).includes(q))
}
export function sorted(rows,key='n',asc=false){
 const value=r=>key==='name'?r.c.name:key==='images'?r.imageCount:key==='rank'?r.rank?.rank:key==='pct'?r.rank?.pct:r[key]
 return [...rows].sort((a,b)=>{
  const x=value(a),y=value(b)
  if(x==null||y==null)return x==null&&y==null?0:x==null?1:-1
  return (asc?1:-1)*(typeof x==='string'?x.localeCompare(y):x-y)||a.c.name.localeCompare(b.c.name)
 })
}
export function reason(r){
 const items=[]
 if(r.level==='high')items.push('RNA 前 25%')
 else if(r.status==='undetected')items.push('RNA < 1 nTPM')
 else if(r.level==='low')items.push('RNA 后 25%')
 else if(r.status==='detected')items.push('RNA 可检出')
 if(present(r.m))items.push('质谱有定量')
 if(r.qualified.length)items.push('有支持或增强验证的定位图像')
 else if(r.hasSignal)items.push('ICC 有定位注释')
 else if(r.imageCount)items.push('有图未标定位')
 if(r.conflict)items.push('需复核差异')
 if(identityWarning(r.c))items.push(r.c.cv?'身份档案有提示':'缺少 CVCL')
 return items.join(' · ')||'该组合没有测量数据'
}
export const flatRow=(r,g,version)=>({
 version,ensembl:g.id,gene:g.name,cell_id:r.c.id,cell_line:r.c.name,identity_alerts:r.c.alerts??[],source_cvcl_rna:r.c.sourceCv??null,source_model_ms:r.c.sid??null,nTPM:r.n,TPM:r.t,pTPM:r.p,
 detection_nTPM:1,rna_status:r.status,rank:r.rank?.rank??null,percentile:r.rank?.pct??null,
 ms_relative_intensity:r.m,ms_zscore:r.z,ms_status:present(r.m)?'quantified':'missing',ms_uniprot:present(r.m)?g.msAccession:null,
 ms_percentile:r.mr?.pct??null,icc_status:r.hasSignal?'annotated':r.assays.length?'assayed_no_location':'missing',
 icc_locations:r.loc.join('|'),icc_intensity:null,positive_fraction:null,icc_images:r.imageCount,
 antibody_ids:unique(r.assays.map(a=>a.ab)).join('|'),comment:r.conflict,source:proteinURL(g),
 rna_doi:'10.1038/s41467-023-41132-w',ms_doi:present(r.m)?'10.1016/j.ccell.2022.06.010':null,icc_doi:r.assays.length?'10.1126/science.aal3321':null
})
export function locationRows(g,version,ids=null){
 const rows=[]
 const header={version,gene:g.name,ensembl:g.id,source:proteinURL(g)+'/subcellular',doi:'10.1126/science.aal3321'}
 for(const [role,vals] of [['main',g.main],['additional',g.extra]])for(const loc of vals)
  rows.push({...header,scope:'protein',role,term:loc,go:g.go?.[loc]??null,reliability:g.reliability,location_level:Object.keys(g.levels||{}).filter(k=>g.levels[k].includes(loc)).join('|'),spatial_variation:g.variation?.includes(loc),intensity_variation:g.intensityVar?.includes(loc),cell_cycle:g.cycle?.join('|')})
 for(const a of g.assays){
  if(ids&&!ids.has(a.cell))continue
  for(const l of a.locs.length?a.locs:[null]){
   rows.push({...header,scope:'cell_assay',role:l?'observed':'no_annotation',term:l?.term??null,go:l?.go??null,cell_id:a.cell,cell_line:a.cellName,antibody:a.ab,rrid:a.rrid,condition:a.condition,validation:a.validation,antibody_targets:a.targets,wb_validation:a.westernBlot?.validation??null,source_annotation_sets:a.sourceLocations??null,
    spatial_variation:l?.spatial??null,intensity_variation:l?.intensity??null,
    phase:null,location_intensity:null,cell_fraction:null,images:a.images.map(i=>i.url).join('|')})
  }
 }
 if(g.predicted||g.predLoc)rows.push({...header,scope:'protein',role:'prediction',term:g.predicted||g.predLoc})
 return rows
}
export function cellRow(c,version){
 return {version,...c,rrid:c.cv?'RRID:'+c.cv:null,source:cellURL(c),str_test:null,mycoplasma_test:null,culture:null,passage:null}
}
export function tableText(rows,fmt='tsv'){
 if(fmt==='json')return JSON.stringify(rows,null,2)
 if(!rows.length)return ''
 const keys=unique(rows.flatMap(Object.keys))
 const sep=fmt==='csv'?',':'\t'
 const quote=x=>{
  if(x==null)return ''
  if(typeof x==='number')return String(x)
  let v=typeof x==='object'?JSON.stringify(x):String(x)
  if(/^[\s\u0000-\u001f]*[=+@\-]/u.test(v))v="'"+v
  return '"'+v.replaceAll('"','""')+'"'
 }
 return '\uFEFF'+[keys,...rows.map(r=>keys.map(k=>r[k]))].map(row=>row.map(quote).join(sep)).join('\r\n')+'\r\n'
}
export function agreement(a){
 if(a.pairs<3||a.rho==null)return '不足以判断'
 return a.rho>=.5?'同向趋势较明显':a.rho<=-.5?'反向趋势较明显':'一致性有限'
}
export function summarize(a){
 const brief=r=>({cell:r.c.name,id:r.c.id,nTPM:r.n,ms:r.m,icc:r.loc,why:reason(r)})
 return {gene:a.g.name,id:a.g.id,rna:{threshold_nTPM:1,coverage:a.coverage,hpaCancerSpecificity:a.g.specificity,detected:a.detected.length,measured:a.rs.n,missing:a.rows.length-a.rs.n,top:a.highest.map(brief),bottom:a.lowest.map(brief)},protein:{msQuantified:a.ms.n,iccWithLocation:a.withSignal.length,antibodies:a.totalAbs,images:a.images},
  location:{main:a.g.main,additional:a.g.extra,spatialVariation:a.g.variation,cellCycle:a.g.cycle,prediction:a.g.predicted||a.g.predLoc},agreement:{pairs:a.pairs,spearman:a.rho,interpretation:agreement(a),review:a.conflicts.length},
  candidateControls:{iccPositive:a.controls.pos.slice(0,3).map(brief),rnaLowOnly:a.controls.low.slice(0,3).map(brief),multipleAntibodies:a.controls.validation.slice(0,3).map(brief),rules:'Exclude missing CVCL and flagged identities. ICC candidates need detectable RNA, a single-target Supported or Enhanced ICC with location and image, and no discrepancy. Low RNA candidates must lack MS quantification and ICC localization. No verified negatives.'},source:proteinURL(a.g)}
}
