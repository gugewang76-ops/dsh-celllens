import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {state,normalize,rankStats,spearman,coverage,analyze,passes,sorted,flatRow,tableText,locationRows,cellRow,reason,identityWarning} from '../src/analysis.js'
import {boardLink,decodeBoard} from '../src/share.js'
import {readTIFF,decodeFile} from '../ui/tiff.js'

const ids=['a','b','c','d','e','f']
const cells=ids.map(id=>({id,name:id,cv:id,aliases:[],tissue:'Skin',sex:'Female'}))
cells[4].alerts=['Caution: reference conflict']
const img={url:'https://images.proteinatlas.org/35/674_H5_5_blue_red_green.jpg'}
const assay=(cell,ab,term,validation,targets=1)=>({cell,ab,condition:'human cell lines',validation,targets,locs:[{term}],images:[img]})
const g={name:'DEMO',id:'ENSG00000000001',main:['Cytosol'],extra:[],go:{Cytosol:'GO:0005829'},predLoc:'Secreted',rna:[[1],[0],[.9],null,[8],[4]],ms:{1:[0,2],3:[-2,0]},
 assays:[assay('a','AB1','Cytosol','Approved'),assay('a','AB2','Mitochondria','Supported'),assay('b','AB3','Cytosol','Approved'),assay('e','AB4','Cytosol','Enhanced'),assay('f','AB5','Cytosol','Enhanced',2)]}
const a=analyze(g,cells)

test('zero and sub-threshold RNA differ from missing values',()=>{
 assert.deepEqual([undefined,null,NaN,Infinity,0,.99,1,2].map(state),['missing','missing','missing','missing','undetected','undetected','detected','detected'])
 assert.equal(a.detected.length,3);assert.equal(a.rs.n,5);assert.equal(a.ms.n,2)
 const r=flatRow(a.rows[1],g,'v')
 assert.equal(r.nTPM,0);assert.equal(r.ms_status,'quantified');assert.equal(r.ms_relative_intensity,0)
 assert.equal(flatRow(a.rows[3],g,'v').nTPM,null)
 assert.equal(flatRow(a.rows[2],g,'v').icc_intensity,null)
 assert.equal(cellRow(cells[3],'v').mycoplasma_test,null)
})
test('ties, outlier ranks and missing-last sort in both directions',()=>{
 const s=rankStats([4,null,3,3,9])
 assert.equal(s.n,4);assert.equal(s.table.get(3).pct,16.67)
 assert.deepEqual(s.table.get(3),{pct:16.67,rank:3,ties:2})
 assert.equal(rankStats([0]).table.get(0).pct,50)
 for(const order of [false,true])assert.equal(sorted(a.rows,'n',order).at(-1).c.id,'d')
})
test('rank correlation handles constant input, ties and sparse pairs',()=>{
 assert.equal(spearman([[0,2],[1,3]]),null)
 assert.equal(spearman([[1,1],[1,4],[1,9]]),null)
 assert.equal(spearman([[1,2],[1,2],[9,10]]),1)
 assert.equal(spearman([[0,3],[5,2],[10,1]]),-1)
 assert.ok(Math.abs(spearman([[1,10],[1,20],[3,30]])-Math.sqrt(3)/2)<1e-9)
})
test('interpret detection scope only when there is a denominator',()=>{
 assert.equal(coverage(0,0),'无 RNA 测量');assert.equal(coverage(1,9),'仅单株检出')
 assert.equal(coverage(3,4),'广泛检出');assert.equal(coverage(0,40),'均低于阈值')
})
test('combined assay filters cannot mix antibodies or conditions',()=>{
 const r=a.rows[0]
 assert.ok(!passes(r,{location:'Cytosol',validation:'qualified'}))
 assert.ok(passes(r,{location:'Mitochondria',validation:'Supported',ab:'AB2',tissue:'Skin'}))
 assert.ok(!passes(r,{condition:'iPSCs'}));assert.ok(!passes(r,{sex:'Male'}))
 assert.ok(passes(a.rows[1],{modality:'conflict'}))
 assert.ok(!passes(a.rows[3],{modality:'rna'}));assert.ok(passes(a.rows[3],{modality:'ms',level:'missing'}))
})
test('candidate policy excludes contradictory, multi-target and flagged records',()=>{
 assert.deepEqual(a.controls.pos.map(r=>r.c.id),['a'])
 assert.deepEqual(a.controls.low.map(r=>r.c.id),['c'])
 assert.equal(a.controls.validation.length,0)
 assert.ok(!a.rows[5].qualified.length)
 assert.ok(identityWarning(cells[4]));assert.ok(identityWarning({}))
 assert.match(reason(a.rows[1]),/复核/)
 assert.doesNotMatch(reason(a.rows[2]),/阴性/)
})
test('annotation export preserves scope and prediction, never fills a percentage',()=>{
 const loc=locationRows(g,'1',new Set(['a']))
 assert.equal(loc[0].go,'GO:0005829')
 assert.equal(loc.filter(r=>r.scope==='cell_assay').length,2)
 assert.equal(loc.filter(r=>r.scope==='cell_assay')[0].cell_fraction,null)
 assert.equal(loc.at(-1).role,'prediction')
 assert.equal(a.rows[3].loc.length,0)
})
test('CSV and TSV quote dangerous text without mutating negative numbers or JSON',()=>{
 const rows=[{a:'=2+2',b:'\t@SUM',c:-1.5,d:'"x,"\nline',e:null}]
 for(const format of ['tsv','csv']){
  const s=tableText(rows,format)
  assert.ok(s.startsWith('\uFEFF'));assert.ok(s.includes("'=2+2"));assert.ok(s.includes("'\t@SUM"))
  assert.ok(s.includes('""x,""'));assert.ok(s.includes('-1.5'));assert.ok(!s.includes("'-1.5"))
 }
 assert.deepEqual(JSON.parse(tableText(rows,'json')),rows)
})
test('normalization is exact after handling RRID, separators and Ensembl versions',()=>{
 assert.equal(normalize(' RRID:CVCL_0037 '),'CVCL0037')
 assert.equal(normalize('ENSG00000146648.22'),'ENSG00000146648')
 assert.equal(normalize('U‑2 OS'),normalize('U2OS'))
})
test('share links never copy URL credentials or note contents',()=>{
 const b={genes:[g.id],selected:['a','b'],f:{level:'high'},focus:g.id,order:'name',match:'one',metric:'m',all:false,asc:true,notes:[{text:'private'}]}
 const link=boardLink(b,'v1','http://user:pass@127.0.0.1:3000/?token=nope#s')
 assert.ok(!/pass|user:|token|nope|private/.test(link))
 const {notes,...clean}=b
 assert.deepEqual(decodeBoard(link,'v1',cells),clean)
 assert.throws(()=>decodeBoard(link,'v2',cells))
 assert.throws(()=>decodeBoard(link,'v1',[]))
 assert.throws(()=>decodeBoard('#celllens=%','v1',cells))
 assert.throws(()=>decodeBoard(boardLink({...b,genes:[g.id,g.id]},'v1','http://127.0.0.1'),'v1',cells))
})
function fixture(little=true,bits=16){
 const b=new ArrayBuffer(126),v=new DataView(b)
 const s=(i,n)=>v.setUint16(i,n,little),l=(i,n)=>v.setUint32(i,n,little)
 s(0,little?0x4949:0x4d4d);s(2,42);l(4,8);s(8,8)
 for(const [j,[k,val]] of [[256,2],[257,2],[258,bits],[259,1],[262,1],[273,118],[277,1],[279,bits/2]].entries()){
  const p=10+j*12;s(p,k);s(p+2,3);l(p+4,1);s(p+8,val)
 }
 ;[0,5,16,bits===16?65535:255].forEach((x,i)=>bits===16?s(118+2*i,x):v.setUint8(118+i,x))
 return b
}
test('classic TIFF decoding preserves pixels, both byte orders, gzip and bounds',async()=>{
 for(const little of [true,false])for(const bits of [8,16]){
  const b=fixture(little,bits);const raw=readTIFF(b);assert.equal(raw.min,0);assert.equal(raw.max,2**bits-1)
  assert.deepEqual([...raw.data],[0,5,16,raw.max])
  const gzip=await decodeFile(new Blob([gzipSync(Buffer.from(b))]))
  assert.deepEqual([...gzip.data],[...raw.data])
 }
 assert.throws(()=>readTIFF(new ArrayBuffer(9)))
 const bad=fixture();new DataView(bad).setUint16(54,5,true);assert.throws(()=>readTIFF(bad))
})
