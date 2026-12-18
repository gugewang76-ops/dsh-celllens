export const serviceKey='cellLensAtlas'
const stringCodec=cap=>({
 mode:'strict',typeSymbol:'dsh-celllens#string',
 create:()=>({parse(value){
  if(typeof value!=='string'||value.length>cap)throw Error('Invalid CellLens message')
  return value
 }})
})
export const descriptors=[{
 id:'dsh-celllens#cellLensAtlas/read',namespace:serviceKey,service:serviceKey,method:'read',
 invocation:{kind:'direct'},parameters:[{name:'payload',wire:'payload',source:'json',codec:stringCodec(12000)}],
 result:stringCodec(1600000),cancellation:{parameter:'signal'},sourceLocation:{file:'src/wire.js',line:9,column:1}
}]
export const definition={package:'dsh-celllens',descriptors}
