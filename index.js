import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import {openCatalog,InputError,check} from './src/catalog.js'
import {summarize,flatRow,cellRow,unique,proteinURL,reason} from './src/analysis.js'
import {serviceKey,descriptors,definition} from './src/wire.js'

export const name='celllens'
export const inject=['tools','skills']
const out={schema:{type:'string'},render:(_input,text)=>[{type:'text',text}]}
const str=description=>({type:'string',description})
const list=description=>({type:'array',items:{type:'string'},description})
const obj=(properties,required)=>({type:'object',properties,required,additionalProperties:false})
const queries=[
 ['celllens_search','Search human protein or cell-line identifiers, aliases, antibody IDs and a curated list of clones. Report all exact alternatives before resolving ambiguity.',obj({query:str('Gene symbol, Ensembl, UniProt, clone, HPA/CAB code, cell name or RRID'),kind:{type:'string',enum:['gene','cell','all']}},['query'])],
 ['celllens_profile','Summarize measured expression, subcellular localization and limitations for one human protein. A cell ID additionally returns that cell line and its individual assays. Read the celllens skill.',obj({gene:str('Unique gene ID or exact name'),cell:str('Optional unambiguous cell-line name or ID')},['gene'])],
 ['celllens_cell','Read human cell-line identity, reference metadata and imaging coverage. Reference STR is not batch QC.',obj({cell:str('Cell-line name or identifier')},['cell'])],
 ['celllens_compare','Compare measured human RNA, MS and ICC annotations for a small set of genes and cell lines. No predictions in the measured matrix. Descriptive data review only.',obj({genes:list('1 to 5 unique identifiers'),cells:list('1 to 12 exact cell-line names or IDs')},['genes','cells'])],
 ['celllens_locations','Browse HPA localization with a Chinese or English RNA-independent location or GO cellular component term.',obj({location:str('Such as Mitochondria, 线粒体, GO:0005739'),role:{type:'string',enum:['main','extra','all']}},['location'])]
]
const caveat='RNA < 1 nTPM denotes below threshold. Null is missing. MS values are relative within one protein. Missing annotation or a weak image does not establish a negative control. Sources may differ by batch.'
export function answer(db,key,args){
 const version=db.meta.version
 const sources=db.meta.sources.map(x=>({name:x.name,doi:x.doi,url:x.url,version:x.version}))
 const gene=q=>db.resolve(q,'gene'),cell=q=>db.resolve(q,'cell')
 if(key==='celllens_search')return {version,...db.search(args.query,args.kind,14),sources}
 if(key==='celllens_locations'){
  check(typeof args.location==='string'&&args.location.trim().length>0)
  const label=args.location.trim().toUpperCase()
  const q=new Map([['细胞膜','质膜'],['细胞质','细胞质基质'],['细胞核','核质'],['纺锤丝','纺锤体']]).get(label)||label
  const matched=Object.entries(db.terms).filter(([k,v])=>[k.toUpperCase(),v.zh,v.go].includes(q))
  if(!matched.length)return {version,possibleTerms:Object.values(db.terms).map(t=>t.zh)}
  return {version,interpretedAs:q!==label?q:undefined,matches:matched.map(([k,v])=>({location:k,...v,...db.browse({term:k,role:args.role,limit:12})})),sources}
 }
 if(key==='celllens_cell'){
  const id=cell(args.cell)
  const c=db.cells[db.lines.get(id)]
  return {version,cell:cellRow(c,version),proteinsWithImages:db.browse({cell:id,limit:14}),sources,caveat}
 }
 if(key==='celllens_profile'){
  const a=db.stats(gene(args.gene))
  const result={version,...summarize(a),clonesForLookupOnly:a.g.clones,sources,caveat}
  if(args.cell){
   const row=a.byId.get(cell(args.cell))
   result.measurement=flatRow(row,a.g,version)
   result.assays=row.assays.slice(0,12).map(v=>({antibody:v.ab,rrid:v.rrid,condition:v.condition,validation:v.validation,westernBlot:v.westernBlot??null,targets:v.targets,locations:v.locs,images:v.images.map(i=>i.url)}))
   result.assayCount=row.assays.length
  }
  return result
 }
 if(key==='celllens_compare'){
  check(Array.isArray(args.genes)&&args.genes.length>=1&&args.genes.length<=5&&Array.isArray(args.cells)&&args.cells.length>=1&&args.cells.length<=12,'每次比较 1–5 个基因及 1–12 株细胞。')
  const gs=unique(args.genes.map(gene)),cs=unique(args.cells.map(cell))
  return {version,proteins:gs.map(id=>{
   const a=db.stats(id)
   return {gene:a.g.name,id,source:proteinURL(a.g),rows:cs.map(cid=>{
    const r=a.byId.get(cid)
    return {cell:r.c.name,id:cid,nTPM:r.n,rnaStatus:r.status,msRelative:r.m,locations:r.loc,antibodies:unique(r.assays.map(v=>v.ab)),review:r.conflict,reason:reason(r)}
   })}
  }),sources,caveat}
 }
 throw new InputError('未知工具。')
}
export function wireReply(db,payload,signal){
 signal?.throwIfAborted()
 try{
  check(typeof payload==='string'&&payload.length<=12000)
  const req=JSON.parse(payload)
  const text=JSON.stringify(db.invoke(req))
  return req.op==='image'||text.length<30000?'J'+text:'Z'+gzipSync(text,{level:2}).toString('base64')
 }catch(e){return 'E'+(e instanceof InputError?e.message:'无法读取本地数据，请检查数据包。')}
}
export function apply(ctx){
 let current
 const db=()=>current??=openCatalog()
 const path=new URL('./skills/celllens/SKILL.md',import.meta.url)
 const source=readFileSync(path,'utf8').replaceAll('\r','')
 const [meta,content]=source.slice(4).split('\n---\n')
 const provider=definition.package
 const info={name,provider,source:'bundled',description:meta.match(/^description:\s*(.+)$/m)[1],invocation:{userInvocable:true,modelInvocable:true},
  resourceBase:{kind:'directory',path:fileURLToPath(new URL('.',path)).replaceAll('\\','/')}}
 ctx.skills.registerProvider(()=>({name:provider,
  async list(){return {complete:true,candidates:[{...info,rank:600,locator:fileURLToPath(path)}]}},
  async get(c){if(c.name===name)return {...info,content}}
 }))
 for(const [key,description,parameters] of queries){
  ctx.tools.register({name:key,description,parameters,output:out,async execute(args,{signal}={}){
   signal?.throwIfAborted()
   try{return JSON.stringify(answer(db(),key,args))}
   catch(e){return JSON.stringify({error:e instanceof InputError?e.message:'数据包未正确加载，请在蛋白在哪里中检查。',measurementsUnavailable:true})}
  }})
 }
 ctx.inject(['typert'],host=>{
  const service={async read(payload,signal){
   try{return wireReply(db(),payload,signal)}catch(e){signal?.throwIfAborted();return 'E数据包未正确加载，请核验版本。'}
  }}
  service.typertRemote=Object.freeze({service,serviceKey,namespace:serviceKey})
  host.provide(serviceKey,service)
  host.typert.register({package:provider,face:'host',schemas:[],invocations:descriptors,model:{services:[],events:[],objects:[]}})
 })
}
