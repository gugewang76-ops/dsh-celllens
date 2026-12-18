import React,{useState,useRef,useEffect} from 'react'
import {useApp,Btn,download,pretty} from './shared.jsx'
import {fmt,unique,proteinURL,agreement,reason,present} from '../src/analysis.js'
import {mark} from './brand.jsx'
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const style='@page{size:A4;margin:16mm 15mm 16mm}*{box-sizing:border-box}body{font:13px/1.65 "Noto Sans CJK SC","Microsoft YaHei","PingFang SC",Arial,sans-serif;color:#1a3454;background:white;margin:0;font-variant-numeric:tabular-nums}main{max-width:800px;margin:auto}header,footer{display:flex;align-items:center;gap:10px;justify-content:space-between;border-bottom:2px solid #1656ae;padding-bottom:10px}header b{color:#143e76;display:flex;align-items:center;gap:9px;font-size:17px}img{width:29px;height:29px}h1{font-size:25px;line-height:1.25;margin:20px 0 6px;letter-spacing:-.4px}small,p,footer{color:#445e7d}p{margin:5px 0 12px}h2{color:#1656ae;font-size:16px;margin:20px 0 7px;break-after:avoid}h3{font-size:14px;margin:8px 0}a{color:#1656ae;text-decoration:none}article{background:linear-gradient(112deg,#f3f9ff,white 68%);border:1px solid #cbdff5;padding:12px 15px;margin-bottom:12px;border-radius:10px;break-inside:avoid}article b{font-size:18px;color:#1656ae}article p{margin:2px 0}.metrics{display:flex;gap:25px;margin:9px 0}.metrics div{flex:1;border-top:1px solid #cbdff5;padding-top:5px}.metrics strong{font-size:19px;display:block;color:#1656ae}table{border-collapse:collapse;width:100%;font-size:11px;line-height:1.5;table-layout:fixed}th,td{padding:6px 5px;border-bottom:1px solid #dce8f7;text-align:left;overflow-wrap:anywhere;vertical-align:middle}th{background:#e8f3ff;color:#134a8c}tr{break-inside:avoid}small{font-size:11px}td:nth-child(1){font-weight:600}thead{display:table-header-group}tbody tr:nth-child(even) td{background:#f6faff}aside{border-left:3px solid #518fee;background:#f2f8ff;border-radius:0 6px 6px 0;padding:9px 12px;margin:8px 0;break-inside:avoid}.ref{break-inside:avoid;font-size:11px;overflow-wrap:anywhere}footer{border-top:1px solid #bdd6f5;border-bottom:0;font-size:11px;margin-top:18px;padding:9px 0}body.plain{font-size:12px;line-height:1.47}body.plain article{padding:9px 12px;margin-bottom:8px}body.plain th,body.plain td{padding:4px 5px}body.plain h2{font-size:15px;margin:11px 0 5px}body.plain h1{margin:13px 0 5px}body.plain aside{padding:6px 10px}body.plain footer{margin-top:10px}body.plain .metrics{margin:6px 0}body.plain .metrics strong{font-size:17px}.sources{break-inside:avoid}h1,article,p{overflow-wrap:anywhere}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}@media screen{body{padding:25px 28px}}'
export function makeReport(as,rows,meta,terms,board,detail){
 const locs=items=>safe(items.map(t=>terms[t]?.zh||t).join('、')||'未报告')
 const scope=new Set(rows.map(r=>r.c.id))
 const filterLabels={cellText:'细胞系',location:'定位',validation:'验证',level:'RNA',tissue:'组织',disease:'疾病',ab:'抗体',condition:'类别',lineage:'谱系',modality:'数据',sex:'性别',site:'部位'}
 const included=Object.entries(board?.f||{}).filter(([,v])=>v).map(([k,v])=>(filterLabels[k]||k)+' '+(terms[v]?.zh||pretty(v)))
 const names=as.map(a=>a.g.name).join(' / ')
 const title=board?'细胞系证据比较':names+' 表达与定位'
 let html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>蛋白在哪里 · '+safe(title)+'</title><style>'+style+'</style><body class="'+(!board&&!detail?'plain':'')+'"><main>'
 html+='<header><b><img alt="" src="'+mark+'">蛋白在哪里 <small>细胞系表达与亚细胞定位</small></b><small>'+safe(meta.version)+' · '+safe(meta.built)+' 整理</small></header>'
 html+='<h1>'+safe(title)+'</h1><p>'+(board?safe(names)+' · ':'')+rows.length+' 株细胞系 · '+as.length+' 个蛋白'+(included.length?' · '+safe(included.join('，')):'')+'</p>'
 if(board)html+='<p>筛选作用于 '+safe(board.match==='all'?'所有蛋白':as.find(a=>a.g.id===board.focus)?.g.name)+'，结果使用保存时的排序。下列名次、检出率与相关性按全库有值的细胞系计算。</p>'
 html+='<h2>全库概览</h2>'
 for(const a of as){
  const {g}=a
  const pos=a.controls.pos.find(r=>scope.has(r.c.id)),low=a.controls.low.find(r=>scope.has(r.c.id))
  const label=r=>r?safe(r.c.name)+' ('+fmt(r.n)+' nTPM)':'依据不足'
  html+='<article><b>'+safe(g.name)+'</b>　'+safe(g.desc)+'<br><small><a href="'+proteinURL(g)+'">'+safe(g.id)+'</a> · '+safe(g.uni.join(' / '))+'</small>'
  html+='<div class="metrics">'+[[a.rs.n?a.detected.length+' / '+a.rs.n:'无数据','RNA 检出 / 有值'],[a.ms.n,'质谱有值株数'],[a.totalAbs.length,'ICC 抗体编号'],[a.images,'图像视野']].map(([n,t])=>'<div><strong>'+n+'</strong><small>'+t+'</small></div>').join('')+'</div>'
  html+='<p>HPA 总体主要定位　'+locs(g.main)+'　　附加定位　'+locs(g.extra)+'</p>'
  html+='<p>最高　'+label(a.highest[0])+'　　最低　'+label(a.lowest[0])+'　　并列时列举一株</p>'
  html+='<p>RNA / 质谱　'+agreement(a)+'，ρ '+fmt(a.rho,3)+'，配对 '+a.pairs+' 株，需复核 '+a.conflicts.length+' 株。</p>'
  html+='<p>所选范围内的 ICC 阳性候选　'+label(pos)+'　　低 RNA 候选　'+label(low)+'</p>'
  html+='<p>周期注释　'+safe(g.cycle?.join(' / ')||'未报告')+' · 条件依赖尚不能判断。</p>'
  html+='</article>'
 }
 html+='<aside>RNA 检出阈值为 1 nTPM。未检出仍有测量值，无数据表示缺测。质谱仅作同一蛋白的相对比较。ICC 为观察注释，不跨抗体、曝光或批次比较强度。低 RNA 不能证实蛋白阴性。</aside>'
 for(const a of as){
  const sample=board||detail?rows.map(r=>a.rows[r.i]):[...new Set([...a.highest.slice(0,2),...a.lowest.slice(0,2),...a.controls.pos.slice(0,1),...a.controls.low.slice(0,1)])]
  if(!sample.length){html+='<p>没有满足条件的测量记录。</p>';continue}
  html+='<h2>'+safe(a.g.name)+(board?' · 选择范围':detail?' · 完整明细':' · 极值及对照举例')+'　'+sample.length+' 株</h2>'
  html+='<table><colgroup><col style="width:17%"><col style="width:12%"><col style="width:11%"><col style="width:12%"><col style="width:24%"><col style="width:24%"></colgroup><thead><tr><th>细胞系</th><th>nTPM</th><th>TPM</th><th>质谱</th><th>ICC 定位 / 编号</th><th>依据</th></tr></thead><tbody>'
  for(const r of sample){
   html+='<tr><td>'+safe(r.c.name)+'<br><small>'+safe(r.c.id)+'</small></td><td>'+fmt(r.n)+(r.status==='undetected'?'<br>未检出':'')+'</td><td>'+fmt(r.t)+'</td><td>'+fmt(r.m,3)+'</td><td>'+(r.assays.length?locs(r.loc)+'<br>'+safe(unique(r.assays.map(x=>x.ab)).join(' / ')):'无数据')+'</td><td>'+safe(r.conflict||reason(r))+'</td></tr>'
  }
  html+='</tbody></table>'
 }
 html+='<div class="sources"><h2>证据边界与引用</h2><p>候选需有 CVCL 且无身份档案警示。阳性候选需 RNA 达阈值且有单靶标 Supported 或 Enhanced 定位图，无明显差异。低 RNA 候选排除已有定位或质谱定量的情况。跨库样本和批次可能不同。</p>'
 for(const a of as)html+='<div class="ref">Human Protein Atlas v26 · '+safe(a.g.name)+'　<a href="'+proteinURL(a.g)+'">'+proteinURL(a.g)+'</a></div>'
 for(const x of meta.sources)html+='<div class="ref">'+safe(x.cite+' · '+x.version)+' · <a href="https://doi.org/'+x.doi+'">doi.org/'+x.doi+'</a></div>'
 return html+'<footer><span>蛋白在哪里 · 来源论文 DOI，整理版无独立 DOI</span><span>人类细胞系 · 研究资料</span></footer></div></main></body></html>'
}
export function Report({analyses,rows,filters}){
 const {meta,terms,notify}=useApp()
 const [open,show]=useState(false),[detail,toggle]=useState(false)
 const iframe=useRef(null)
 useEffect(()=>{if(!open)return;const k=e=>{if(e.key==='Escape')show(false)};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[open])
 const html=open?makeReport(analyses,rows,meta,terms,filters,detail):''
 function print(){try{iframe.current.contentWindow.focus();iframe.current.contentWindow.print()}catch{notify('此窗口不支持打印，请保存 HTML 并用浏览器打开。')}}
 return <>
 <Btn icon="file" disabled={!rows.length} onClick={()=>show(true)}>导出报告</Btn>
 {open&&<div className="cl-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)show(false)}}><div role="dialog" aria-label="报告预览" className="cl-dialog report">
 <div className="cl-row"><h2>报告预览</h2><Btn icon="close" onClick={()=>show(false)} title="关闭报告"/></div>
 <div className="cl-wrap">{!filters&&<label><input type="checkbox" checked={detail} onChange={e=>toggle(e.target.checked)}/> 全部 {rows.length} 株明细</label>}
 <Btn icon="download" onClick={()=>download('蛋白在哪里-'+analyses[0].g.name+'-'+meta.version+'.html',html,'text/html;charset=utf-8')}>下载 HTML</Btn><Btn kind="primary" icon="file" onClick={print}>打印 / 另存为 PDF</Btn></div>
 <small>在浏览器打印面板选择「另存为 PDF」。报告不含本地记录。{rows.length*analyses.length>1000&&(filters||detail)?'明细较长，批量数据亦可用 TSV 导出。':''}</small>
 <iframe title="打印报告" ref={iframe} srcDoc={html} sandbox="allow-modals allow-same-origin"/>
 </div></div>}
 </>
}
