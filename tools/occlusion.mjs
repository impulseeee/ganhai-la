// Ambient visibility at each vertex, via orthographic depth maps on a Fibonacci sphere.
import {buildModel} from '../src/models.js'
import {writeFileSync} from 'node:fs'
function bake(mesh) {
 const P=mesh.attributes.position.array,N=mesh.attributes.normal.array,faces=mesh.index.array
 const n=P.length/3, size=320, samples=96, depth=new Float32Array(size*size)
 const points=new Float32Array(P.length), weight=new Float32Array(n),light=new Float32Array(n)
 for(let s=0;s<samples;s++){
  const t=s*2.399963, h=2*(s+.5)/samples-1, r=Math.sqrt(1-h*h),c=Math.cos(t),d=Math.sin(t)
  let ax=r*c,ay=r*d,az=h
  for(let i=0;i<P.length;i+=3){
    const x=P[i],y=P[i+1],z=P[i+2]
    points[i]=(d*x-c*y+1)*size/2
    points[i+1]=(h*(c*x+d*y)-r*z+1)*size/2
    points[i+2]=x*ax+y*ay+z*az
  }
  depth.fill(-2)
  for(let j=0;j<faces.length;j+=3){
    const a=faces[j]*3,b=faces[j+1]*3,k=faces[j+2]*3
    const x=points[a],y=points[a+1],u=points[b],v=points[b+1],p=points[k],q=points[k+1]
    const lo=Math.ceil(Math.min(x,u,p)),hi=Math.floor(Math.max(x,u,p)),bot=Math.ceil(Math.min(y,v,q)),top=Math.floor(Math.max(y,v,q))
    const den=(u-x)*(q-y)-(v-y)*(p-x)
    if(!den)continue
    for(let iy=bot;iy<=top;iy++)for(let ix=lo;ix<=hi;ix++){
      const b1=((ix-x)*(q-y)-(iy-y)*(p-x))/den, b2=((iy-y)*(u-x)-(ix-x)*(v-y))/den
      if(b1<0||b2<0||b1+b2>1)continue
      const off=iy*size+ix,z=points[a+2]*(1-b1-b2)+points[b+2]*b1+points[k+2]*b2
      depth[off]=Math.max(depth[off],z)
    }
  }
  for(let i=0;i<n;i++){
   const j=i*3, l=ax*N[j]+ay*N[j+1]+az*N[j+2]
   if(l<=0)continue
   const z=depth[Math.round(points[j+1])*size+Math.round(points[j])]
   weight[i]+=l
   if(z<points[j+2]+.006+.004/l)light[i]+=l
  }
 }
 return Uint8Array.from(light,(v,i)=>weight[i]?Math.round(255*v/weight[i]):255)
}
const maps=[]
for(let i=0;i<12;i++) {const m=buildModel(i);console.log(i,m.attributes.position.count);maps.push(bake(m))}
writeFileSync('./public/art/ao.bin',Buffer.concat(maps))
