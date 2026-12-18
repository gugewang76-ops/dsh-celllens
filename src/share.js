const filterKeys=['location','lineage','validation','condition','ab','site','disease','tissue','sex','cellText','modality','level']
const keys=['genes','selected','f','all','metric','focus','order','asc','match']
export function serializeBoard(b,version){
 const data={v:version}
 for(const k of keys)data[k]=b[k]
 return data
}
export function boardLink(b,version,base){
 const url=new URL(base)
 url.search='';url.username='';url.password=''
 url.hash='celllens='+encodeURIComponent(JSON.stringify(serializeBoard(b,version)))
 return url.href
}
export function decodeBoard(text,version,cells){
 const hash=String(text).split('#celllens=')[1]
 if(!hash||hash.length>18000)throw Error('请粘贴「蛋白在哪里」生成的比较链接。')
 let b
 try{b=JSON.parse(decodeURIComponent(hash))}catch{throw Error('链接格式损坏。')}
 if(b?.v!==version)throw Error('数据版本不同。请在同一版本中打开这组比较。')
 const valid=(a,max,p)=>Array.isArray(a)&&a.length<=max&&a.every(s=>typeof s==='string'&&p(s))&&a.length===new Set(a).size
 if(!valid(b.genes,10,s=>/^ENSG[0-9]{11}$/.test(s))||!b.genes.length||!valid(b.selected,64,s=>cells.some(c=>c.id===s)))throw Error('链接中的蛋白或细胞系无效。')
 const v={genes:b.genes,selected:b.selected,all:!!b.all,metric:['n','m','icc'].includes(b.metric)?b.metric:'n',asc:!!b.asc,
  match:b.match==='all'?'all':'one',order:b.genes.includes(b.order)||b.order==='name'?b.order:b.genes[0],focus:b.genes.includes(b.focus)?b.focus:b.genes[0],f:{}}
 for(const k of filterKeys)if(typeof b.f?.[k]==='string'&&b.f[k].length<=128)v.f[k]=b.f[k]
 return v
}
