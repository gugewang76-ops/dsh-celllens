import anchors,{shared} from './hpa-ids.js'

const imageHost='https://images.proteinatlas.org/'
const recordHost='https://v26.proteinatlas.org/'
const groups={'human cell lines':'human_cell_lines','ciliated cell lines':'ciliated_cell_lines','iPSCs':'iPSCs'}
const planeColors=new Set(['blue','red','green','yellow'])
const validPrefix=/^[0-9]+\/[a-zA-Z0-9_-]+$/
const standard=/^[0-9]+_[A-Z][0-9]+_[0-9]+$/
const merged=/^(?:_(?:blue|red|green|yellow))+\.jpg$/
export function hpaChannel(img,ch,raw=false){
 if(!validPrefix.test(img?.prefix)||!planeColors.has(ch)||!Object.hasOwn(img.channels||{},ch))return null
 return imageHost+img.prefix+'_'+ch+(raw?'.tif.gz':'.jpg')
}
function hpaRecord(id,prefix,condition){
 const path=recordHost+id+'/subcellular'
 const group=path+'#'+groups[condition]
 const field=prefix.split('/')[1]
 const data=anchors[id+'/'+prefix]
 const stack=Array.isArray(data)?{index:data[1],planes:data[2],imageId:data[3]}:null
 const number=stack?data[0]:data
 const hash=Number.isSafeInteger(number)&&number>0?'imid_'+number:
  condition==='human cell lines'&&standard.test(field)?'image_'+field:null
 return {field,stack,experiment:hash?path+'#'+hash:group,section:group,direct:Boolean(hash)}
}
// Only accept URLs belonging to this particular public gene, antibody and field.
// Never use a user filename, a trial URL, or a browser blob as a source link.
export function hpaField(g,a,img){
 const id=g?.id,ab=a?.ab,prefix=img?.prefix,url=img?.url
 if(!/^ENSG[0-9]{11}$/.test(id)||!validPrefix.test(prefix)||!/^[A-Z]+[0-9]+$/.test(ab))return null
 if(!Object.hasOwn(groups,a.condition)||img.key!==id+'/'+ab+'/'+prefix)return null
 const base=imageHost+prefix
 if(typeof url!=='string'||!url.startsWith(base)||!merged.test(url.slice(base.length)))return null
 const link=hpaRecord(id,prefix,a.condition)
 return {
  provider:'Human Protein Atlas',version:'26.0',geneId:id,gene:g.name,antibody:ab,
  cellLine:a.cellName,cellId:a.cell,condition:a.condition,prefix,...link,original:url,
  sharedWith:(shared[prefix]||[]).filter(([gid])=>gid!==id).map(([geneId,gene])=>({
   geneId,gene,experiment:hpaRecord(geneId,prefix,a.condition).experiment
  })),
  doi:'10.1126/science.aal3321'
 }
}
export function fieldRow(item,version){
 const h=item.hpa
 if(!h)return null
 return {
  version,provider:h.provider,source_version:h.version,gene:h.gene,ensembl:h.geneId,
  cell_line:h.cellLine,cell_id:h.cellId,antibody:h.antibody,condition:h.condition,
  field:h.prefix,experiment:h.experiment,original_jpeg:h.original,experiment_table:h.section,
  z_index:h.stack?.index??null,z_planes:h.stack?.planes??null,hpa_plane_id:h.stack?.imageId??null,
  also_indexed_under:h.sharedWith.map(v=>v.gene+' ('+v.geneId+')').join(' | '),
  other_gene_records:h.sharedWith.map(v=>v.experiment).join(' | '),
  ...Object.fromEntries([...planeColors].map(ch=>['tiff_gz_'+ch,hpaChannel(item.img,ch,true)])),doi:h.doi
 }
}
