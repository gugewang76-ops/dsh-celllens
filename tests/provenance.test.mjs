import {test} from 'node:test'
import assert from 'node:assert/strict'
import {openCatalog} from '../src/catalog.js'
import {hpaField,hpaChannel,fieldRow} from '../ui/hpa.js'
const db=openCatalog()
const records='https://v26.proteinatlas.org/'
const pixels='https://images.proteinatlas.org/'
function pick(id,prefix){
 const g=db.get(id)
 const a=g.assays.find(v=>v.images.some(im=>im.prefix===prefix))
 const img=a.images.find(im=>im.prefix===prefix)
 const hpa=hpaField(g,a,img)
 return {g,a,img,hpa}
}
test('Public field links preserve HPA v26 gene, cell, antibody and exact image path',()=>{
 const eg=pick('ENSG00000146648','35/674_H5_5'),tom=pick('ENSG00000173726','11562/51_H5_1')
 assert.equal(eg.hpa.cellLine,'A-431')
 assert.equal(eg.hpa.antibody,'CAB000035')
 assert.equal(eg.hpa.experiment,records+'ENSG00000146648/subcellular#image_674_H5_5')
 assert.equal(eg.hpa.section,records+'ENSG00000146648/subcellular#human_cell_lines')
 assert.equal(eg.hpa.original,pixels+'35/674_H5_5_blue_red_green.jpg')
 assert.equal(tom.hpa.experiment,records+'ENSG00000173726/subcellular#image_51_H5_1')
 assert.equal(tom.hpa.original,pixels+'11562/51_H5_1_blue_red_green.jpg')
 assert.equal(tom.hpa.antibody,'HPA011562')
 assert.equal(tom.hpa.direct,true)
 assert.equal(tom.hpa.stack,null)
 assert.deepEqual(eg.hpa.sharedWith,[])
 const row=fieldRow(eg,db.meta.version)
 assert.equal(row.original_jpeg,eg.img.url)
 assert.equal(row.experiment,eg.hpa.experiment)
 assert.equal(row.tiff_gz_green,pixels+'35/674_H5_5_green.tif.gz')
 assert.equal(row.doi,'10.1126/science.aal3321')
})
test('Cropped HPA filename and a stack plane link to their own HPA viewers',()=>{
 const crop=pick('ENSG00000000003','4109/1843_B2_17_cr5af971a263864')
 assert.equal(crop.hpa.experiment,records+'ENSG00000000003/subcellular#imid_692253')
 assert.equal(crop.hpa.original,crop.img.url)
 const z=pick('ENSG00000146648','18530/2166_A10_29')
 assert.equal(z.hpa.experiment,records+'ENSG00000146648/subcellular#imid_1088224')
 assert.equal(z.hpa.section,records+'ENSG00000146648/subcellular#ciliated_cell_lines')
 assert.deepEqual(z.hpa.stack,{index:1,planes:12,imageId:1088221})
 assert.equal(z.hpa.original,pixels+'18530/2166_A10_29_blue_red_green.jpg')
 assert.equal(fieldRow(z,db.meta.version).hpa_plane_id,1088221)
})
test('Ambiguous suffixes use a verified numeric HPA id and iPSC images use the iPSC section',()=>{
 const short=pick('ENSG00000163867','11004/85_G10_1')
 assert.equal(short.hpa.experiment,records+'ENSG00000163867/subcellular#imid_16109')
 const stem=pick('ENSG00000002834','12072/2269_G6_1')
 assert.equal(stem.hpa.section,records+'ENSG00000002834/subcellular#iPSCs')
 assert.equal(stem.hpa.experiment,records+'ENSG00000002834/subcellular#imid_1640518')
 assert.deepEqual(stem.hpa.stack,{index:1,planes:25,imageId:1640507})
})
test('The same HPA field under multiple genes retains links for the selected gene',()=>{
 const t=pick('ENSG00000167552','39247/563_B12_1')
 const b=t.hpa.sharedWith.find(v=>v.gene==='TUBA1B')
 assert.ok(b&&!t.hpa.sharedWith.some(v=>v.geneId===t.g.id))
 const other=pick(b.geneId,t.img.prefix)
 assert.equal(other.hpa.original,t.hpa.original)
 assert.notEqual(other.hpa.experiment,t.hpa.experiment)
 assert.equal(other.hpa.experiment,b.experiment)
 assert.ok(fieldRow(t,db.meta.version).other_gene_records.includes(b.experiment))
 assert.ok(other.hpa.sharedWith.some(v=>v.geneId===t.g.id))
 assert.match(fieldRow(t,db.meta.version).also_indexed_under,/TUBA1B/)
})
test('Invalid image URLs, identifiers, unsupported channels and mismatched fields cannot produce source links',()=>{
 const {g,a,img}=pick('ENSG00000146648','35/674_H5_5')
 for(const url of [img.url+'?token=123',img.url+'#x',img.url.replace('/35/','/36/'),img.url.replace('org/','org.invalid/'),img.url.replace('https:','http:'),'file:///local.tiff','blob:test','data:image/jpeg;base64,eA==',null]){
  assert.equal(hpaField(g,a,{...img,url}),null)
 }
 assert.equal(hpaField(g,{...a,ab:'HPA018530'},img),null)
 assert.equal(hpaField({...g,id:'ENSG00000173726'},a,img),null)
 assert.equal(hpaField(g,{...a,condition:'missing'},img),null)
 assert.equal(hpaField(g,a,{...img,key:undefined}),null)
 assert.equal(hpaChannel(img,'../../x'),null)
 assert.equal(hpaChannel({...img,channels:{}},'red'),null)
 assert.equal(hpaChannel({...img,prefix:'../../foo'},'red',true),null)
 assert.equal(fieldRow({hpa:null},db.meta.version),null)
 assert.equal(db.get('ENSG00000000005').assays.flatMap(a=>a.images).length,0)
})
