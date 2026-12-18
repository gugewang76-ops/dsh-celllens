import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {openCatalog,hash,InputError} from '../src/catalog.js'
import {summarize,passes,flatRow} from '../src/analysis.js'
import {wireReply,answer,apply} from '../index.js'
import {createApi} from '../scripts/api.mjs'

const db=openCatalog()
const full=db.meta.panel==='full'
const gene='ENSG00000146648'
const cell='CVCL_0037'
const a=db.stats(gene)
const site=()=>db.get(gene).assays.find(x=>x.ab==='CAB000035'&&x.cell===cell)
test('released catalog size, species, version and provenance',()=>{
 assert.equal(db.meta.species,'Homo sapiens')
 assert.equal(db.meta.version,'26.20261218.2-'+(full?'full':'compact'))
 const s=db.meta.stats
 assert.deepEqual([s.genes,s.cells,s.rnaCells,s.rnaGenes,s.rna],[20162,full?1488:1208,1206,full?20162:277,full?24315372:334062])
 assert.equal(s.msCells,full?948:0)
 assert.equal(Object.keys(db.terms).length,49)
 assert.equal(s.assays,50596);assert.equal(s.images,101111);assert.equal(s.distinctImages,94947)
 assert.equal(s.antibodiesWithWB,6657)
 assert.equal(Object.keys(db.meta.raw).length,full?9:7)
 if(full){
  assert.equal(s.ms,4876285);assert.equal(s.msGenes,8356)
  assert.equal(db.cells.filter(x=>x.hpa&&x.sid).length,668)
 }else{assert.equal(db.meta.sources.length,3);assert.equal(db.genes.filter(x=>x.hasMs).length,0)}
})
test('aliases, clone catalogs, antibody RRID, protein and cell identifiers',()=>{
 for(const q of ['ERBB1','egfr','P00533','ENSG00000146648.3','D38B1','CAB000035','AB_1848044','4267'])
  assert.equal(db.resolve(q,'gene'),gene,q)
 for(const q of ['A431','A–431','RRID: CVCL_0037'])assert.equal(db.resolve(q,'cell'),cell)
 assert.equal(db.resolve('MCF7','cell'),'CVCL_0031')
 assert.equal(db.resolve('U2OS','cell'),'CVCL_0042')
 assert.equal(db.resolve('CVCL_V618','cell'),'CVCL_1658')
 assert.equal(db.resolve('CVCL_X507','cell'),'CVCL_1637')
 assert.equal(db.search('D38B1').results[0].field,3)
 assert.equal(db.search('CAB000035').results[0].field,2)
 assert.equal(db.search('P00533').results[0].field,0)
 assert.equal(db.get('ENSG00000064489').name,'BORCS8-MEF2B')
})
test('ambiguous clone and disconnected AF22 records never silently merge',()=>{
 assert.equal(db.search('D1H2').exact,6)
 assert.equal(db.search('AF22','cell').exact,2)
 assert.throws(()=>db.resolve('D1H2','gene'),/多个/)
 assert.throws(()=>db.resolve('AF22','cell'),/多个/)
 assert.throws(()=>db.resolve('Unknown-x-Not-real','gene'),InputError)
 assert.throws(()=>db.search(''),InputError)
 assert.throws(()=>db.search('x'.repeat(113)),InputError)
 assert.throws(()=>db.invoke({op:'bad'}),InputError)
})
test('EGFR reproduces the source measurements; the compact panel does not invent MS',()=>{
 assert.deepEqual([a.rs.n,a.detected.length,a.highest[0].n,a.highest[0].t,a.lowest[0].rank.ties],[1206,912,2978,2608.8,32])
 assert.equal(a.highest[0].c.id,cell);assert.equal(a.controls.pos[0].c.id,cell)
 assert.equal(a.byId.get(cell).m,full?9.532081:null)
 assert.equal(a.ms.n,full?732:0);assert.equal(a.pairs,full?519:0)
 assert.ok(full?Math.abs(a.rho-.750888229986661)<1e-10:a.rho===null)
 assert.ok(a.controls.low.every(r=>!r.hasSignal&&r.m===null&&r.n<1))
 assert.ok(a.controls.pos.every(r=>!r.c.alerts?.length&&r.qualified.length&&r.n>=1))
 assert.equal(db.stats('ENSG00000064489').rs.n,full?1206:0)
 const a431=a.byId.get(cell)
 assert.ok(passes(a431,{validation:'qualified',level:'high',location:'Plasma membrane'}))
 assert.equal(flatRow(a431,a.g,db.meta.version).icc_intensity,null)
})
test('HPA overall terms and unique field annotation histories are both accessible',()=>{
 assert.ok(a.g.main.includes('Plasma membrane'))
 assert.ok(db.terms.Mitochondria.count>1000)
 assert.equal(db.terms.Mitochondria.go,'GO:0005739')
 assert.ok(db.browse({term:'Mitochondria',q:'TOMM20',role:'main'}).total>0)
 assert.ok(db.browse({cell,term:'Plasma membrane',q:'EGFR',role:'main'}).results.some(x=>x.id===gene))
 assert.throws(()=>db.browse({term:'unknown'}),InputError)
 assert.throws(()=>db.resolve('GCKR','gene'),/多个/)
 const g=db.get('ENSG00000084734')
 assert.equal(g.assays.filter(x=>x.sourceLocations?.length===2).length,1)
 assert.equal(new Set(g.assays.flatMap(x=>x.images.map(i=>i.key))).size,g.assays.flatMap(x=>x.images).length)
 assert.equal(site().westernBlot.validation,'Supported')
 assert.equal(site().locs[0].go,'GO:0005886')
})
test('image reads are bounded by known field, channel and supplied public files',()=>{
 const img=site().images[0]
 const origin=JSON.parse(readFileSync(new URL('../data/example/origin.json',import.meta.url)))
 for(const ch of ['merged','green','red','blue','yellow']){
  const part=db.image(gene,img.key,ch)
  assert.ok(part.size>10000)
  const bytes=Buffer.concat(Array.from({length:part.parts},(_,i)=>Buffer.from(db.image(gene,img.key,ch,i).content,'base64')))
  assert.equal(bytes.length,part.size)
  assert.equal(hash(bytes),origin.files.find(x=>x.url===part.url).sha256)
 }
 assert.throws(()=>db.image(gene,img.key,'unknown'),InputError)
 assert.throws(()=>db.image(gene,'../not-an-image','green'),InputError)
 assert.throws(()=>db.image(gene,img.key,'green',-1),InputError)
 assert.throws(()=>db.image(gene,img.key,'merged',0,true),InputError)
})
test('DSH remote round trips compressed public JSON, reports malformed requests, cancels',()=>{
 const req=data=>wireReply(db,JSON.stringify(data))
 const result=req({op:'init'})
 assert.equal(result[0],'Z')
 const decoded=JSON.parse(gunzipSync(Buffer.from(result.slice(1),'base64')))
 assert.equal(decoded.defaultId,gene)
 assert.equal(decoded.cells.length,db.cells.length)
 assert.match(req({op:'search',q:'D38B1'}),/^J/)
 assert.match(req({op:'open',path:'/'}),/^E/)
 assert.match(wireReply(db,'{'),/^E/)
 assert.match(wireReply(db,'x'.repeat(12001)),/^E/)
 const ac=new AbortController();ac.abort()
 assert.throws(()=>wireReply(db,'{}',ac.signal),/aborted/)
})
test('DSH skill registration, five read-only tools and evidence outputs',async()=>{
 const tools=new Map();let provider
 apply({tools:{register:t=>tools.set(t.name,t)},skills:{registerProvider:f=>provider=f()},inject(){}})
 assert.equal(tools.size,5)
 assert.equal((await provider.list()).candidates[0].name,'celllens')
 assert.match((await provider.get({name:'celllens'})).content,/celllens_profile/)
 const use=(key,args)=>answer(db,'celllens_'+key,args)
 assert.equal(use('search',{query:'D38B1'}).results[0].id,gene)
 assert.equal(use('profile',{gene:'EGFR',cell:'A431'}).assays[0].antibody,'CAB000035')
 assert.equal(use('cell',{cell:'MCF7'}).cell.cv,'CVCL_0031')
 assert.equal(use('compare',{genes:['EGFR','TOMM20'],cells:['A431','U2OS']}).proteins[0].rows.length,2)
 assert.equal(use('locations',{location:'线粒体'}).matches[0].go,'GO:0005739')
 assert.equal(use('locations',{location:'细胞膜'}).matches[0].go,'GO:0005886')
 assert.throws(()=>use('compare',{genes:[],cells:[]}),InputError)
})
test('loopback v1 API enforces token and origin, validates range and exports filtered rows',async t=>{
 assert.throws(()=>createApi({token:'too-short'}),InputError)
 const {server,token}=createApi()
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 t.after(()=>new Promise(r=>{server.close(r);server.closeAllConnections()}))
 const host='http://127.0.0.1:'+server.address().port
 const headers={Authorization:'Bearer '+token}
 const call=(path,more={})=>fetch(host+path,{headers:{...headers,...more}})
 assert.equal((await fetch(host+'/v1/manifest')).status,401)
 assert.equal((await call('/v1/manifest',{Origin:'https://example.org'})).status,401)
 assert.equal((await fetch(host+'/v1/manifest',{headers,method:'POST'})).status,405)
 assert.equal((await call('/v1/genes/D1H2')).status,400)
 assert.equal((await call('/v1/browse?role=typo')).status,400)
 assert.equal((await call('/v1/search?q=EGFR&limit=2000')).status,400)
 assert.equal((await call('/v1/genes/%')).status,400)
 assert.equal((await call('/v1/other')).status,404)
 const manifest=await (await call('/v1/manifest')).json()
 assert.equal(manifest.version,db.meta.version)
 const chunk=await call(manifest.bulk,{Range:'bytes=0-7'})
 assert.equal(chunk.status,206)
 assert.equal((await chunk.arrayBuffer()).byteLength,8)
 assert.equal((await call(manifest.bulk,{Range:'bytes=100-80'})).status,416)
 assert.equal((await call('/v1/search?q=MCF7')).status,200)
 const loc=await (await call('/v1/genes/EGFR/locations')).json()
 assert.ok(loc.rows.some(x=>x.role==='main'&&x.go==='GO:0005886'))
 const cmp=await (await call('/v1/compare?genes=EGFR,TOMM20&cells=A431,U2OS&level=high&location=Plasma%20membrane&validation=qualified')).json()
 assert.equal(cmp.rows.length,2);assert.equal(cmp.rows[1].cell_id,cell)
 const profile=await (await call('/v1/genes/EGFR/summary')).json()
 assert.equal(profile.summary.rna.detected,912)
 const file=await call('/v1/genes/EGFR/expression?format=tsv&level=nd')
 assert.match(file.headers.get('content-type'),/tab-separated/)
 assert.equal((await file.text()).trim().split('\r\n').length,295)
})
