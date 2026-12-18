#!/usr/bin/env node
// Optional read-only v1 loopback API. The DSH plugin never binds a port.
import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {randomBytes,timingSafeEqual} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {check,openCatalog,InputError} from '../src/catalog.js'
import {flatRow,locationRows,cellRow,tableText,summarize,unique,passes} from '../src/analysis.js'
const fallback=fileURLToPath(new URL('../data/compact.cla',import.meta.url))
export function createApi({file=process.env.CELLLENS_DATA||fallback,token=randomBytes(32).toString('base64url')}={}){
 check(typeof token==='string'&&token.length>=32&&token.length<512,'令牌太短。')
 const db=openCatalog(file),v=db.meta.version
 const expected=Buffer.from('Bearer '+token)
 const server=createServer({maxHeaderSize:8192},async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'")
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('X-CellLens-Version',v)
  const send=(status,x)=>{
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
   res.end(JSON.stringify(x))
  }
  try{
   const header=Buffer.from(req.headers.authorization||'')
   if(req.headers.host!=='127.0.0.1:'+server.address().port||req.headers.origin||header.length!==expected.length||!timingSafeEqual(header,expected))return send(401,{error:'需要本地访问令牌。'})
   if(req.method!=='GET')return send(405,{error:'GET only'})
   const u=new URL(req.url,'http://127.0.0.1'),p=u.pathname,q=k=>u.searchParams.get(k)||''
   const format=q('format')||'json'
   check(['tsv','csv','json'].includes(format))
   function data(rows,name){
    if(format==='json')return send(200,{version:v,sources:db.meta.sources,rows})
    res.writeHead(200,{'Content-Type':(format==='tsv'?'text/tab-separated-values':'text/csv')+'; charset=utf-8','Content-Disposition':'attachment; filename="celllens-'+name+'-'+v+'.'+format+'"'})
    res.end(tableText(rows,format))
   }
   const filters=()=>Object.fromEntries(['location','validation','tissue','lineage','disease','level','site','sex','cellText','condition','ab','modality'].filter(k=>q(k)).map(k=>[k,q(k)]))
   if(p==='/v1/manifest')return send(200,{...db.meta,bulk:'/v1/releases/'+v+'/catalog.cla',size:statSync(file).size})
   if(p==='/v1/releases/'+v+'/catalog.cla'){
    const size=statSync(file).size
    const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
    const start=range?Number(range[1]):0,end=range?.[2]?Math.min(Number(range[2]),size-1):size-1
    if((req.headers.range&&!range)||start>end||start>=size)return send(416,{error:'无效的下载范围。'})
    if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
    res.writeHead(range?206:200,{'Content-Length':end-start+1,'Accept-Ranges':'bytes','Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="celllens-'+v+'.cla"'})
    await pipeline(createReadStream(file,{start,end}),res)
    return
   }
   if(p==='/v1/search')return send(200,{version:v,...db.search(q('q'),q('kind')||'all',Number(q('limit')||24))})
   if(p==='/v1/terms')return send(200,{version:v,terms:db.terms})
   if(p==='/v1/browse')return send(200,{version:v,...db.browse({q:q('q'),cell:q('cell')?db.resolve(q('cell'),'cell'):'',term:q('term'),role:q('role'),reliability:q('reliability'),hasImage:q('hasImage')==='1',start:+q('start'),limit:Number(q('limit')||24)})})
   if(p==='/v1/cells')return data(db.cells.map(c=>cellRow(c,v)),'cells')
   if(p.startsWith('/v1/cells/')){
    const cell=db.resolve(decodeURIComponent(p.slice('/v1/cells/'.length)),'cell')
    return send(200,{version:v,identity:cellRow(db.cells[db.lines.get(cell)],v),imaging:db.browse({cell,start:+q('start')})})
   }
   if(p==='/v1/compare'){
    const ids=unique(q('genes').split(',')),cs=unique(q('cells').split(','))
    check(ids.length&&ids.length<=10&&cs.length<=64,'支持 1–10 个蛋白、最多 64 个指定细胞系。省略 cells 参数取所有细胞。')
    const cells=unique(cs.map(c=>db.resolve(c,'cell')))
    const analyses=unique(ids.map(i=>db.resolve(i,'gene'))).map(id=>db.stats(id))
    const f=filters()
    const focus=q('focus')?db.resolve(q('focus'),'gene'):analyses[0].g.id
    const ref=analyses.find(a=>a.g.id===focus)
    check(ref&&(!q('match')||['one','all'].includes(q('match'))),'筛选蛋白需在比较组中，match 参数可取 one 或 all。')
    const eligible=(cells.length?cells.map(cid=>ref.byId.get(cid)):ref.rows).filter(r=>q('match')==='all'?analyses.every(a=>passes(a.rows[r.i],f)):passes(r,f))
    const rows=eligible.flatMap(r=>analyses.map(a=>flatRow(a.rows[r.i],a.g,v)))
    return data(rows,'comparison')
   }
   const m=p.match(/^\/v1\/genes\/([^/]+)(?:\/(expression|locations|assays|summary))?$/)
   if(m){
    const id=db.resolve(decodeURIComponent(m[1]),'gene'),a=db.stats(id)
    if(m[2]==='expression'){const f=filters();return data(a.rows.filter(r=>passes(r,f)).map(r=>flatRow(r,a.g,v)),id+'-expression')}
    if(m[2]==='locations')return data(locationRows(a.g,v),id+'-locations')
    if(m[2]==='assays')return send(200,{version:v,gene:id,source:'Human Protein Atlas',assays:a.g.assays})
    return send(200,{version:v,summary:summarize(a),sources:db.meta.sources})
   }
   return send(404,{error:'未知资源或版本。'})
  }catch(e){
   if(res.headersSent){res.destroy();return}
   send(e instanceof InputError||e instanceof URIError?400:500,{error:e instanceof InputError?e.message:'请求无效或数据不可用。'})
  }
 })
 return {server,token,db}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.argv[2]||38479)
 if(!Number.isInteger(port)||port<0||port>65535)throw Error('Invalid port')
 const {server,token,db}=createApi({token:process.env.CELLLENS_API_TOKEN||undefined})
 server.listen(port,'127.0.0.1',()=>{
  console.log('蛋白在哪里 '+db.meta.version+' • http://127.0.0.1:'+server.address().port+'/v1/manifest')
  if(!process.env.CELLLENS_API_TOKEN)console.log('Temporary bearer token (do not share) '+token)
 })
}
