import { openSync,closeSync,readSync,statSync,existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { analyze,normalize,unique } from './analysis.js'

const compact=fileURLToPath(new URL('../data/compact.cla',import.meta.url))
const optionalCache=process.env.CELLLENS_CACHE
const example=fileURLToPath(new URL('../data/example/',import.meta.url))
export const hash=value=>createHash('sha256').update(value).digest('hex')
export class InputError extends Error {constructor(text){super(text);this.name='CellLensInputError'}}
export function check(ok,msg='请核对查询条件。'){if(!ok)throw new InputError(msg)}
const brief=g=>({kind:'gene',id:g.id,name:g.name,desc:g.desc,uni:g.uni,main:g.main,extra:g.extra,reliability:g.reliability,images:g.images.length,rna:g.hasRna,ms:g.hasMs})
const lineBrief=c=>({kind:'cell',id:c.id,name:c.name,desc:c.disease,cv:c.cv,site:c.site,images:c.images})
function termsFor(g,isCell){
 const sets=isCell?[[g.id,g.name,g.canonical,g.sid],g.aliases]:
 [[g.id,g.name,...g.uni],g.aliases,g.abs,g.clones,[g.desc]]
 return sets.map(keys=>unique(keys).map(k=>[normalize(k),k]))
}
function searchIndex(genes,cells){
 const list=[]
 const exact=new Map()
 for(const [arr,line] of [[genes,false],[cells,true]]){
  for(const obj of arr){
   const fields=termsFor(obj,line)
   const view=line?lineBrief(obj):brief(obj)
   const row={fields,view,line}
   list.push(row)
   for(const [kind,pairs] of fields.entries()){
    if(kind===4)continue
    for(const [k,original] of pairs){
     if(!exact.has(k))exact.set(k,new Map())
     if(!exact.get(k).has(obj.id))exact.get(k).set(obj.id,{...view,match:original,field:kind})
    }
   }
  }
 }
 return {list,exact}
}
export function validateQuery(s){
 check(typeof s==='string'&&s.trim().length>0&&s.length<=112&&normalize(s),'请输入不超过 112 字的名称或标识。')
 return normalize(s)
}
function pageSpec(o,max=96){
 const start=o.start??0,limit=o.limit??24
 check(Number.isInteger(start)&&start>=0&&start<100000&&Number.isInteger(limit)&&limit>0&&limit<=max)
 return {start,limit}
}
function jpegURL(img,ch){
 check(ch==='merged'||['blue','green','red','yellow'].includes(ch)&&Object.hasOwn(img.channels,ch),'没有此通道。')
 const url=ch==='merged'?img.url:'https://images.proteinatlas.org/'+img.prefix+'_'+ch+'.jpg'
 check(/^https:\/\/images\.proteinatlas\.org\/\d+\/[\w-]+\.jpg$/.test(url),'不是已知的图像地址。')
 return url
}
export function openCatalog(file=process.env.CELLLENS_DATA||compact,{cache=optionalCache}={}){
 const size=statSync(file).size
 function read(pos,len){
  if(!Number.isSafeInteger(pos)||!Number.isSafeInteger(len)||pos<0||len<1||len>32e6||pos+len>size)throw Error('Data bounds')
  const fd=openSync(file,'r')
  try{
   const b=Buffer.alloc(len)
   let i=0;while(i<len){const n=readSync(fd,b,i,len-i,pos+i);if(!n)throw Error('Truncated data');i+=n}
   return b
  }finally{closeSync(fd)}
 }
 const unpack=(pos,len)=>JSON.parse(gunzipSync(read(pos,len),{maxOutputLength:96*1024*1024}))
 const head=read(0,8),indexSize=head.readUInt32LE(4)
 if(head.toString('ascii',0,4)!=='CL01')throw Error('Bad data version')
 const data=unpack(8,indexSize)
 const {meta,cells,terms,genes}=data
 const map=new Map(genes.map(g=>[g.id,g]))
 const lines=new Map(cells.map((c,i)=>[c.id,i]))
 if(map.size!==genes.length||lines.size!==cells.length||meta.stats.genes!==genes.length||meta.stats.cells!==cells.length)throw Error('Invalid index')
 const last=genes.at(-1);if(last.pos+last.size+8+indexSize!==size)throw Error('Damaged catalog')
 const counts=new Map(),assays=cells.map(()=>[])
 for(const g of genes){
  for(const t of [...new Set([...g.main,...g.extra])])counts.set(t,(counts.get(t)||0)+1)
  for(const i of g.images)assays[i].push(g)
 }
 for(const [k,t] of Object.entries(terms))t.count=counts.get(k)||0
 const memo=new Map(),statsCache=new Map()
 function get(id){
  const g=map.get(id)
  check(g,'未收录该基因，请先检索并确认 Ensembl ID。')
  if(memo.has(id))return memo.get(id)
  const val=unpack(8+indexSize+g.pos,g.size)
  if(val.id!==id)throw Error('Record mismatch')
  if(memo.size>=48)memo.delete(memo.keys().next().value)
  memo.set(id,val)
  return val
 }
 function stats(id){
  if(!statsCache.has(id)){
   if(statsCache.size>=12)statsCache.delete(statsCache.keys().next().value)
   statsCache.set(id,analyze(get(id),cells))
  }
  return statsCache.get(id)
 }
 let index
 const ix=()=>index??=searchIndex(genes,cells)
 function search(input,kind='all',limit=24){
  const q=validateQuery(input)
  check(['all','gene','cell'].includes(kind)&&Number.isSafeInteger(limit)&&limit>0&&limit<=96)
  const hits=[...(ix().exact.get(q)?.values()??[])].filter(g=>kind==='all'||kind===g.kind)
  hits.sort((a,b)=>a.field-b.field||a.name.localeCompare(b.name))
  const n=hits.length,skip=new Set(hits.map(h=>h.id))
  if(q.length>=2&&hits.length<limit){
   let partial=[]
   for(const item of ix().list){
    if(skip.has(item.view.id)||kind!=='all'&&kind!==item.view.kind)continue
    let score=99,match,field
    for(let j=0;j<item.fields.length;j++){
     for(const [x,k] of item.fields[j]){
      if(!x.includes(q))continue
      const s=(x.startsWith(q)?0:5)+j
      if(s<score){score=s;match=k;field=j}
     }
    }
    if(match)partial.push({...item.view,field,match,score})
   }
   partial.sort((a,b)=>a.score-b.score||a.name.length-b.name.length||a.name.localeCompare(b.name))
   hits.push(...partial.slice(0,limit-n))
  }
  return {exact:n,ambiguous:n>1,results:hits.slice(0,limit).map((h,i)=>({...h,exact:i<n}))}
 }
 function resolve(input,kind){
  const q=validateQuery(input)
  if(kind==='gene'&&map.has(input))return input
  if(kind==='cell'&&lines.has(input))return input
  const hits=[...(ix().exact.get(q)?.values()??[])].filter(h=>h.kind===kind)
  check(hits.length===1,hits.length?'存在多个精确匹配，请用唯一 ID 指定。'+hits.slice(0,6).map(h=>h.name+' '+h.id).join(' / '):'未找到精确匹配，请先检索名称或 ID。')
  return hits[0].id
 }
 function browse(o){
  const {start,limit}=pageSpec(o)
  const q=normalize(o.q)
  check(q.length<=100)
  const t=o.term
  check(!o.role||['main','extra','all'].includes(o.role),'未知定位类型。')
  check(!o.reliability||['Supported','Approved','Enhanced','Uncertain'].includes(o.reliability),'未知验证标签。')
  if(t)check(Object.hasOwn(terms,t),'无法识别定位词。')
  let arr=genes
  if(o.cell){check(lines.has(o.cell),'未知细胞系。');arr=assays[lines.get(o.cell)]}
  const rows=arr.filter(g=>(!t||(o.role==='main'?g.main.includes(t):o.role==='extra'?g.extra.includes(t):g.main.includes(t)||g.extra.includes(t)))&&
   (!o.reliability||o.reliability===g.reliability)&&(!o.hasImage||g.images.length)&&
   (!q||[g.name,g.id,g.desc,...g.aliases,...g.uni].some(x=>normalize(x).includes(q))))
  rows.sort((a,b)=>b.images.length-a.images.length||a.name.localeCompare(b.name))
  return {total:rows.length,results:rows.slice(start,start+limit).map(brief)}
 }
 function image(id,key,ch,chunk=0,raw=false){
  check(typeof key==='string'&&key.length<=240&&Number.isInteger(chunk)&&chunk>=0&&chunk<100)
  const image=get(id).assays.flatMap(a=>a.images).find(i=>i.key===key)
  check(image,'此图像不属于该蛋白。')
  check(!raw||ch!=='merged')
  const url=jpegURL(image,ch).replace(/\.jpg$/,raw?'.tif.gz':'.jpg')
  const name=hash(url)+(raw?'.tif.gz':'.jpg')
  const path=cache&&existsSync(join(cache,name))?join(cache,name):!raw&&image.prefix==='35/674_H5_5'?join(example,name):null
  if(!path)return {url}
  try{
   const bytes=statSync(path).size
   const step=180000
   if(bytes>12*1024*1024||step*chunk>=bytes)return {url}
   const fd=openSync(path,'r')
   try{const b=Buffer.alloc(Math.min(step,bytes-step*chunk));if(readSync(fd,b,0,b.length,chunk*step)!==b.length)return {url}
    return {url,size:bytes,parts:Math.ceil(bytes/step),content:b.toString('base64')}
   }finally{closeSync(fd)}
  }catch{return {url}}
 }
 function invoke(o){
  check(o&&typeof o==='object'&&!Array.isArray(o))
  if(o.op==='init'){
   const g=genes.find(x=>x.name==='EGFR')||genes[0]
   return {meta,cells,terms,defaultId:g.id,extras:['TOMM20','VIM','GAPDH','MKI67','TP53','ACTB','CDH1','G6PD','NPM1','HSPD1','ERBB2'].map(n=>genes.find(x=>x.name===n)).filter(Boolean).map(brief)}
  }
  if(o.op==='search')return search(o.q,o.kind,o.limit)
  if(o.op==='gene')return get(o.id)
  if(o.op==='browse')return browse(o)
  if(o.op==='image')return image(o.id,o.key,o.ch,o.chunk,o.raw===true)
  throw new InputError('不支持的查询。')
 }
 return {get,stats,search,resolve,browse,image,invoke,meta,cells,terms,genes,lines}
}
