import React,{useState,useEffect,useRef,useMemo} from 'react'
import {analyze,unique} from '../src/analysis.js'
import {decodeBoard} from '../src/share.js'
import {Logo,Icon} from './brand.jsx'
import {Context,Picker,Loading,Btn,Ext,tabPages,useLoad} from './shared.jsx'
import {Protein} from './protein.jsx'
import {LinePage,LocationPage} from './browse.jsx'
import {Workbench} from './compare.jsx'
import {Library} from './notes.jsx'
import styles from './style.css'
import visual from './visual.css'
import extra from './extras.css'
class Boundary extends React.Component{
 constructor(props){super(props);this.state={message:null}}
 static getDerivedStateFromError(e){return {message:e.message}}
 render(){
  if(this.state.message)return <div className="cl-empty" role="alert"><strong>本页无法显示</strong><span>{this.state.message}</span><button onClick={()=>{this.setState({message:null});this.props.reset()}}>返回蛋白主页</button></div>
  return this.props.children
 }
}
export function App({request,session,compose}){
 const init=useLoad('init',s=>session.current?.init||request({op:'init'},s))
 return <div className="celllens" lang="zh-CN"><style>{styles+visual+extra}</style>
  {init.value?<Shell request={request} session={session} init={init.value} compose={compose}/>:<Loading state={init}/>}
 </div>
}
function makeBoard(init){
 const genes=[init.defaultId,...init.extras.slice(0,2).map(g=>g.id)]
 const selected=['CVCL_0037','CVCL_0021','CVCL_0042','CVCL_0030','CVCL_0031','CVCL_0023'].filter(id=>init.cells.some(c=>c.id===id))
 return {genes,selected,all:false,metric:'n',focus:genes[0],order:genes[0],asc:false,match:'one',f:{}}
}
function Shell({init,request,session,compose}){
 const {meta,cells,terms,extras}=init
 const initial={gid:init.defaultId,page:0,tab:0,cid:'CVCL_0037',term:'Mitochondria',view:null,board:makeBoard(init)}
 const [s,put]=useState(()=>session.current?.state||initial)
 const [notes,saveNotes]=useState(()=>session.current?.notes||[])
 const [popup,modal]=useState(false)
 const [msg,say]=useState('')
 const timer=useRef(),root=useRef(),tabsEl=useRef(),cache=useRef(new Map())
 useEffect(()=>{session.current={...session.current,init,state:s,notes}},[s,notes])
 useEffect(()=>()=>clearTimeout(timer.current),[])
 function notify(text){say(text);clearTimeout(timer.current);timer.current=setTimeout(()=>say(''),4200)}
 function patch(obj){put(v=>({...v,...obj}))}
 function goTo(obj){
  patch(obj)
  requestAnimationFrame(()=>{if(root.current)root.current.scrollTop=0})
 }
 function showTab(tab,view=null){
  patch({tab,view,page:0})
  requestAnimationFrame(()=>{
   const a=tabsEl.current,b=root.current
   if(a&&b)b.scrollTop+=a.getBoundingClientRect().top-b.getBoundingClientRect().top-10
  })
 }
 const setBoard=b=>put(old=>({...old,board:typeof b==='function'?b(old.board):b}))
 function addGene(g,go=false){
  const genes=unique([...s.board.genes,g.id])
  if(genes.length>10)return notify('一组最多 10 个蛋白，请先移除部分选项。')
  const board={...s.board,genes,focus:go?g.id:s.board.focus,order:go?g.id:s.board.order}
  if(go)goTo({page:3,board});else{setBoard(board);notify(g.name+' 已在比较工作台中')}
 }
 function addCell(c,go=false){
  const selected=unique([...s.board.selected,c.id])
  if(selected.length>64)return notify('手选最多 64 株。可切换到全库筛选。')
  const board={...s.board,selected,all:false}
  if(go)goTo({page:3,board});else{setBoard(board);notify(c.name+' 已在比较工作台中')}
 }
 const focus=o=>o.kind==='cell'?goTo({page:1,cid:o.id}):goTo({page:0,gid:o.id,tab:o.field===3||o.field===2?4:0,view:null,match:o.match})
 async function get(id,signal){
  if(!cache.current.has(id)){
   const value=await request({op:'gene',id},signal)
   signal?.throwIfAborted()
   if(cache.current.size>=24)cache.current.delete(cache.current.keys().next().value)
   cache.current.set(id,analyze(value,cells))
  }
  return cache.current.get(id)
 }
 const main=useLoad(s.gid,signal=>get(s.gid,signal))
 const line=useMemo(()=>new Map(cells.map(c=>[c.id,c])),[cells])
 useEffect(()=>{
  const take=()=>{
   if(!window.location.hash.startsWith('#celllens='))return
   session.current={...session.current,seenHash:location.hash}
   try{const board=decodeBoard(window.location.hash,meta.version,cells);goTo({page:3,board})}catch(e){notify(e.message)}
  }
  if(session.current?.seenHash!==location.hash&&location.hash.startsWith('#celllens='))take()
  window.addEventListener('hashchange',take)
  return ()=>window.removeEventListener('hashchange',take)
 },[])
 useEffect(()=>{
  if(s.page===0&&s.tab&&main.value){
   const handle=requestAnimationFrame(()=>{
    const a=tabsEl.current,b=root.current
    if(a&&b)b.scrollTop+=a.getBoundingClientRect().top-b.getBoundingClientRect().top-10
   })
   return ()=>cancelAnimationFrame(handle)
  }
 },[s.gid,s.page,s.tab,main.value])
 const ctx={meta,cells,line,terms,extras,request,main,s,patch,goTo,tabsEl,showTab,get,notify,addGene,addCell,notes,saveNotes,setBoard,compose,openNotes:()=>modal(true)}
 const a=main.value
 return <Context.Provider value={ctx}>
 <div className="cl-header">
  <div className="cl-headerin">
   <button type="button" className="cl-logo" title="返回蛋白主页" onClick={()=>goTo({page:0,tab:0})}><Logo size={40}/><span className="cl-brandCopy"><strong>蛋白在哪里</strong><span>细胞系表达与亚细胞定位</span></span></button>
   <Picker onPick={focus} placeholder="基因、别名、Ensembl、UniProt、抗体克隆号或细胞系"/>
   <Btn icon="database" kind="subtle" onClick={()=>goTo({page:0,tab:6})} title={'数据版本 '+meta.version}>HPA 26<span className="cl-hide-s"> · {meta.panel==='full'?'扩展库':meta.panel==='compact'?'精简库':'校验样本'}</span></Btn>
  </div>
  <nav>
   {tabPages.map((label,i)=><Btn key={i} icon={['protein','cell','location','compare'][i]} aria-current={s.page===i?'page':undefined} onClick={()=>goTo({page:i,...(i===0?{tab:0,view:null}:{})})}>{label}{i===3&&<em>{s.board.genes.length}</em>}</Btn>)}
   <Btn className="cl-noteopen" title="本地记录" data-saved={notes.length||undefined} icon="file" onClick={()=>modal(true)}>本地记录{notes.length?' · '+notes.length:''}</Btn>
  </nav>
 </div>
 <main ref={root}>
 <div className="cl-content">
 <Boundary key={s.page} reset={()=>goTo({...initial})}>
 {s.page===2?<LocationPage/>:s.page===3?<Workbench/>:!a?<Loading state={main}/>:s.page===1?<LinePage c={line.get(s.cid)||cells[0]} a={a}/>:<Protein a={a}/>}
 </Boundary>
 <footer><span>蛋白在哪里 · {meta.version} · {meta.built}</span>
 <span>数据与图像 <Ext href={'https://v26.proteinatlas.org/'+s.gid}>Human Protein Atlas</Ext> · <Ext href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Ext></span>
 <span>{meta.sources.map((v,i)=><Ext key={i} href={'https://doi.org/'+v.doi}>{v.doi}</Ext>)}</span>
 </footer>
 </div>
 </main>
 {popup&&<Library close={()=>modal(false)} a={a}/>}
 {msg&&<div role="status" className="cl-toast">{msg}</div>}
 </Context.Provider>
}
