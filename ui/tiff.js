// Decode only the classic, uncompressed, single plane grayscale HPA TIFF subset.
// Raw integers are kept separately from the display window.
const invalid=()=>{throw Error('仅支持单通道、未压缩、8/16 位灰度 TIFF 或其 .gz 文件。')}
export function readTIFF(buffer){
 const view=new DataView(buffer)
 if(view.byteLength<16||view.byteLength>72*1024*1024)invalid()
 const little=view.getUint16(0)===0x4949
 if(!little&&view.getUint16(0)!==0x4d4d)invalid()
 const short=i=>view.getUint16(i,little),long=i=>view.getUint32(i,little)
 if(short(2)!==42)invalid()
 const dir=long(4),count=short(dir),tags=new Map()
 if(count>512||dir+count*12+6>view.byteLength||long(dir+2+count*12)!==0)invalid()
 for(let t=0;t<count;t++){
  const i=dir+2+t*12,k=short(i),kind=short(i+2),n=long(i+4)
  if(![256,257,258,259,262,270,273,277,278,279,339].includes(k))continue
  if(![2,3,4].includes(kind)||n>4e6)invalid()
  const unit=kind===2?1:kind===3?2:4,len=unit*n
  const pos=len<=4?i+8:long(i+8)
  if(pos+len>view.byteLength)invalid()
  if(k===270){
   if(kind===2)tags.set(k,new TextDecoder().decode(new Uint8Array(buffer,pos,n)).replace(/\x00+$/,''))
  }else{
   if(n>65536||kind===2)invalid()
   tags.set(k,Array.from({length:n},(_,j)=>unit===2?short(pos+j*2):long(pos+j*4)))
  }
 }
 const field=k=>tags.get(k)?.[0],w=field(256),h=field(257),bits=field(258)
 if(!(w>0&&h>0&&w<=12000&&h<=12000&&w*h<=25e6)||![8,16].includes(bits)||(field(259)??1)!==1||field(262)!==1||(field(277)??1)!==1||(field(339)??1)!==1)invalid()
 const starts=tags.get(273),sizes=tags.get(279)
 if(!starts||starts.length!==sizes?.length)invalid()
 const data=new Uint16Array(w*h)
 let idx=0,min=65535,max=0
 for(let k=0;k<starts.length;k++){
  const end=starts[k]+sizes[k],stride=bits/8
  if(end>view.byteLength||sizes[k]%stride||sizes[k]/stride>data.length-idx)invalid()
  for(let i=starts[k];i<end;i+=stride){const v=bits===16?short(i):view.getUint8(i);data[idx++]=v;if(v<min)min=v;if(v>max)max=v}
 }
 if(idx!==data.length)invalid()
 const xml=tags.get(270)||''
 const meta={}
 if(xml&&!/<!DOCTYPE|<!ENTITY/i.test(xml)&&typeof DOMParser!=='undefined'){
  const doc=new DOMParser().parseFromString(xml,'application/xml')
  const tag=(k,a)=>doc.getElementsByTagNameNS('*',k)[0]?.getAttribute(a)?.trim()
  const unit=tag('Pixels','PhysicalSizeXUnit')||'µm'
  const px=Number(tag('Pixels','PhysicalSizeX'))
  if(['µm','μm','um'].includes(unit)&&Number.isFinite(px)&&px>0)meta.pixel=px
  meta.objective=[tag('Objective','Manufacturer'),tag('Objective','Model'),tag('Objective','NominalMagnification')?tag('Objective','NominalMagnification')+'×':''].filter(Boolean).join(' ')
  if(tag('Plane','ExposureTime'))meta.exposure=tag('Plane','ExposureTime')+' '+(tag('Plane','ExposureTimeUnit')||'单位未注明')
 }
 return {w,h,bits,min,max,data,xml,meta}
}
export async function decodeFile(blob){
 if(!blob||blob.size>48*1024*1024)throw Error('请选择 48 MB 以内的单通道 TIFF。')
 const start=new Uint8Array(await blob.slice(0,2).arrayBuffer())
 let buf
 if(start[0]===31&&start[1]===139){
  const reader=blob.stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  let n=0,chunks=[]
  for(;;){
   const r=await reader.read()
   if(r.done)break
   n+=r.value.byteLength
   if(n>72*1024*1024){await reader.cancel();throw Error('解压后超过 72 MB。')}
   chunks.push(r.value)
  }
  buf=await new Blob(chunks).arrayBuffer()
 }else buf=await blob.arrayBuffer()
 return readTIFF(buf)
}
export function renderPlane(canvas,plane){
 if(!canvas||!plane)return
 const {w,h,min,max,data}=plane
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d'),pix=ctx.createImageData(w,h),scale=255/Math.max(1,max-min)
 for(let i=0;i<data.length;i++){const v=(data[i]-min)*scale;pix.data[i*4]=pix.data[i*4+1]=pix.data[i*4+2]=v;pix.data[i*4+3]=255}
 ctx.putImageData(pix,0,0)
}
