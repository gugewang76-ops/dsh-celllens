import React from 'react'
import {createRoot} from 'react-dom/client'
import {App} from './app.jsx'
const session={current:null}
async function request(query,signal){
 const r=await fetch('/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(query),signal})
 const data=await r.json()
 if(!r.ok)throw Error(data.error)
 return data
}
createRoot(document.getElementById('app')).render(<App request={request} session={session}/>)
