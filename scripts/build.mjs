import {build} from 'esbuild'
import {mkdir,writeFile} from 'node:fs/promises'
const base={bundle:true,charset:'utf8',platform:'browser',target:'es2022',loader:{'.css':'text','.svg':'text'},define:{'process.env.NODE_ENV':'"production"'},legalComments:'inline'}
await Promise.all(['build','lib','build/screens'].map(x=>mkdir(x,{recursive:true})))
await build({...base,entryPoints:['ui/client.jsx'],outfile:'lib/client.js',format:'cjs',external:['react'],
 banner:{js:'window.__ModuleLoader__.load({id:"dsh-celllens",factory:require=>{var module={exports:{}};var exports=module.exports;'},
 footer:{js:'return module.exports},meta:()=>({})});'}})
await build({...base,entryPoints:['ui/dev.jsx'],outfile:'build/dev.js',format:'iife'})
await writeFile('build/dev.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>蛋白在哪里 · 浏览器集成测试</title><style>body,html,#app{margin:0;height:100%;}</style><div id="app"></div><script src="/dev.js"></script></html>')
