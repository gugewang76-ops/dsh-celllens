import React from 'react'
import {definition,serviceKey} from '../src/wire.js'
import {App} from './app.jsx'
import {Logo} from './brand.jsx'
export const inject=['slots','locale','layout','remote','uiWorkspace']
const id='celllens'
export function apply(ctx){
 const session={current:null}
 let read
 ctx.inject(['remote.'+serviceKey],child=>{
  const f=(...args)=>child.remote[serviceKey].read(...args)
  read=f
  return ()=>{if(read===f)read=null}
 })
 ctx.remote.$mount(definition).catch(()=>console.warn('CellLens remote not ready'))
 async function request(query,signal){
  for(let i=0;!read&&i<80;i++){signal?.throwIfAborted();await new Promise(r=>setTimeout(r,90))}
  if(!read)throw Error('未连接「蛋白在哪里」服务。请确认组合包已启用后重试。')
  const result=await read(JSON.stringify(query),signal)
  if(!result?.ok||typeof result.value!=='string')throw Error('连接中断，请重试。')
  const tag=result.value[0],body=result.value.slice(1)
  if(tag==='E')throw Error(body)
  if(tag==='Z'){
   const bytes=Uint8Array.from(atob(body),x=>x.charCodeAt(0))
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
   return new Response(stream).json()
  }
  if(tag!=='J')throw Error('请核对「蛋白在哪里」客户端与数据版本。')
  return JSON.parse(body)
 }
 ctx.effect(()=>ctx.locale.register(id,{zh:{panel:'蛋白在哪里'},en:{panel:'蛋白在哪里'}}),'celllens: locale')
 const t=ctx.locale.bind(id)
 const compose=prompt=>ctx.uiWorkspace.startSession(undefined,{prompt,whenDraftExists:'append'})
 ctx.slots.inject('main',()=>ctx.slots.register({name:'main',key:id,locale:id},()=> <App request={request} session={session} compose={compose}/>))
 ctx.slots.inject('sidebar.panellist',()=>ctx.slots.register({name:'sidebar.panellist',id,order:16,locale:id,label:()=>t('panel')},()=> <Logo size={19}/>))
 if(typeof location!=='undefined'&&location.hash.startsWith('#celllens=')){
  const timer=setTimeout(()=>ctx.layout.selectPanel(id),1000)
  return ()=>clearTimeout(timer)
 }
}
