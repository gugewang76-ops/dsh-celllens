#!/usr/bin/env node
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,statSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {openCatalog,hash} from '../src/catalog.js'
const pkg=JSON.parse(readFileSync('package.json'))
const name=pkg.name+'-'+pkg.version+'.tgz',file='build/'+name
const expected=[
 'README.md','LICENSE','data/clones.json','NOTICES.md','PRIVACY.md','docs/API.md','docs/METHODS.md','index.js','package.json','cordis.patch.yml','lib/client.js','assets/icon.svg','assets/icon.png','data/compact.cla',
 'locale/en.json','locale/zh.json','scripts/api.mjs','skills/celllens/SKILL.md',
 ...['analysis','catalog','share','wire'].map(k=>'src/'+k+'.js'),
 ...readdirSync('data/example').map(k=>'data/example/'+k)
].sort()
assert.equal(pkg.name,'dsh-celllens')
assert.equal(JSON.parse(readFileSync('locale/zh.json')).meta.title,'蛋白在哪里 · 细胞系表达与亚细胞定位')
assert.ok(pkg.keywords.includes('蛋白在哪里'))
assert.equal(pkg.version,'0.1.4')
assert.ok(pkg.private===true&&pkg.license==='SEE LICENSE IN LICENSE')
assert.ok(!pkg.dependencies&&!pkg.optionalDependencies&&!pkg.scripts?.postinstall)
assert.equal(pkg.dsh.client.platform,'web')
assert.ok(pkg.engines.dsh.includes('0.3.0-rc.4'))
assert.equal(pkg.dsh.bundle.patch,'./cordis.patch.yml')
assert.ok(!pkg.scripts.preinstall&&!pkg.scripts.prepare)
for(const file of ['README.md']){
 const names=readFileSync(file,'utf8').match(/dsh-celllens-[0-9.]+\.tgz/g)
 assert.ok(names?.length&&names.every(n=>n===name),'Package path mismatch in '+file)
}
const png=readFileSync('assets/icon.png')
assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[256,256])
const list=execFileSync('tar',['-tzf',file],{encoding:'utf8'}).trim().split(/\r?\n/)
assert.deepEqual(list.sort(),expected.map(k=>'package/'+k))
const sha={}
for(const k of expected){
 const b=execFileSync('tar',['-xOzf',file,'package/'+k],{maxBuffer:32*1024*1024})
 const a=readFileSync(k)
 if(k==='package.json')assert.deepEqual(JSON.parse(b),pkg)
 else assert.ok(a.equals(b),'Local file differs from archive '+k)
 if(/\.(js|md|mjs|svg|json|yml)$/.test(k)){
  const s=b.toString()
  assert.doesNotMatch(s,/\/home\/[^ /]+\/|[a-zA-Z]:\\Users\\|-----BEGIN [A-Z ]*PRIVATE KEY-----|[?&]token=[\w-]{10,}|\b(?:ghp|github_pat|ghs)_[a-zA-Z0-9_]{16,}\b|\bsk-[a-zA-Z0-9]{20,}\b/i,k)
  if(k.endsWith('.json'))JSON.parse(s)
 }
 sha[k]=hash(b)
}
const db=openCatalog('data/compact.cla')
assert.equal(db.meta.panel,'compact');assert.equal(db.meta.sources.length,3)
assert.ok(db.genes.every(g=>!g.hasMs))
assert.ok(!Object.keys(db.meta.raw).some(k=>k.includes('sanger')))
assert.equal(db.meta.stats.rnaGenes,277)
assert.equal(sha['data/compact.cla'],'5d3baa55df4caaa4383289efffd2577f5a4d1fc3d03d4dcd152d0a69eb628e14')
assert.match(readFileSync('lib/client.js','utf8'),/^window\.__ModuleLoader__\.load\(\{id:"dsh-celllens"/)
assert.match(readFileSync('skills/celllens/SKILL.md','utf8'),/^---\nname: celllens\n/)
assert.equal(readFileSync('assets/icon.png').readUInt32BE(0),0x89504e47)
const sample=JSON.parse(readFileSync('data/example/origin.json'))
assert.equal(sample.files.length,5)
for(const q of sample.files)assert.equal(q.sha256,sha['data/example/'+q.name])
assert.equal(db.meta.stats.msCells,0)
assert.ok(db.cells.every(c=>!c.sid&&!c.msSourceCv&&c.tissueSource!=='CMP'))
assert.ok(!pkg.scripts.prepare&&!pkg.scripts.prepack&&!pkg.scripts.install)
assert.ok(readFileSync('LICENSE','utf8').includes('gugewang76-ops'))
assert.equal(pkg.repository.url,'git+https://github.com/gugewang76-ops/dsh-celllens.git')
execFileSync(process.execPath,['scripts/verify-links.mjs'],{stdio:'inherit'})
const report={package:name,bytes:statSync(file).size,sha256:hash(readFileSync(file)),version:db.meta.version,files:sha}
writeFileSync('build/package-manifest.json',JSON.stringify(report,null,2)+'\n')
writeFileSync(file+'.sha256',report.sha256+'  '+name+'\n')
console.log('PASS package payload',expected.length,'files',report.bytes,'bytes',report.sha256)
