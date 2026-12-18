// Offline release gate. Examine every field, not just the UI's first image.
import assert from 'node:assert/strict'
import {openCatalog} from '../src/catalog.js'
import {hpaField,hpaChannel} from '../ui/hpa.js'
import anchors,{shared} from '../ui/hpa-ids.js'
const db=openCatalog(), urls=new Map(), observed=new Set()
const totals={genes:0,fields:0,standard:0,cropped:0,ambiguous:0,stack:0,other:0,uniqueURLs:0,sharedURLs:0}
for(const g of db.genes){
 if(!g.images.length)continue
 const gene=db.get(g.id)
 const fields=gene.assays.flatMap(a=>a.images.map(img=>({a,img})))
 if(fields.length)totals.genes++
 const byId=new Set()
 for(const {a,img} of fields){
  const h=hpaField(gene,a,img)
  assert.ok(h?.direct,img.key)
  assert.equal(h.original,img.url)
  assert.equal(h.geneId,g.id)
  assert.equal(h.cellLine,a.cellName)
  assert.equal(h.antibody,a.ab)
  assert.equal(h.prefix,img.prefix)
  assert.ok(!byId.has(h.prefix))
  byId.add(h.prefix)
  const base='https://v26.proteinatlas.org/'+g.id+'/subcellular#'
  assert.ok(h.experiment.startsWith(base)&&h.section.startsWith(base),img.key)
  const key=g.id+'/'+img.prefix
  const suffix=h.experiment.slice(base.length)
  const isAmbiguous=fields.some(other=>other.img.prefix!==img.prefix&&other.img.prefix.endsWith(h.field))
  const isSimple=/^[0-9]+_[A-Z][0-9]+_[0-9]+$/.test(h.field)
  if(a.condition==='human cell lines'&&isSimple&&!isAmbiguous){
   assert.equal(suffix,'image_'+h.field,img.key)
   assert.equal(h.stack,null)
   totals.standard++
  }else{
   assert.match(suffix,/^imid_[1-9][0-9]*$/,img.key)
   observed.add(key)
   if(a.condition!=='human cell lines'){
    assert.ok(h.stack&&h.stack.index>0&&h.stack.index<=h.stack.planes&&h.stack.imageId>0,img.key)
    totals.stack++
   }else if(!isSimple)totals.cropped++
   else if(isAmbiguous)totals.ambiguous++
   else totals.other++
  }
  for(const ch of Object.keys(img.channels)){
   const stem='https://images.proteinatlas.org/'+h.prefix+'_'+ch
   assert.equal(hpaChannel(img,ch),stem+'.jpg',img.key)
   assert.equal(hpaChannel(img,ch,true),stem+'.tif.gz',img.key)
  }
  const v=urls.get(h.original)||{prefix:h.prefix,genes:[],experiments:new Map(),aliases:[],context:[a.ab,a.cellName,a.condition]}
  assert.deepEqual(v.context,[a.ab,a.cellName,a.condition])
  v.genes.push([g.id,g.name]);v.experiments.set(g.id,h.experiment)
  for(const alias of h.sharedWith)v.aliases.push(alias)
  urls.set(h.original,v)
  totals.fields++
 }
}
for(const {prefix,genes,experiments,aliases} of urls.values()){
 totals.uniqueURLs++
 if(genes.length>1){
  assert.deepEqual(shared[prefix],genes.sort((a,b)=>a[0].localeCompare(b[0])),prefix)
  assert.equal(aliases.length,genes.length*(genes.length-1),prefix)
  for(const alias of aliases)assert.equal(alias.experiment,experiments.get(alias.geneId),prefix)
  totals.sharedURLs++
 }else assert.ok(!shared[prefix],prefix)
}
assert.equal(totals.sharedURLs,Object.keys(shared).length)
assert.equal(totals.fields,db.meta.stats.images)
assert.equal(observed.size,Object.keys(anchors).length)
assert.deepEqual(totals,{genes:13523,fields:101111,standard:87910,cropped:4534,ambiguous:5,stack:8662,other:0,uniqueURLs:94947,sharedURLs:3240})
console.log('PASS HPA field links',db.meta.version,JSON.stringify(totals))
