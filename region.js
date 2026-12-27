import * as T from 'three'
// Clip the visible triangles to a rectangle in the original camera projection.
export function patchGeometry(o,a,index){
 const g=o.geometry,pos=g.attributes.position,ix=g.index
 const mat=new T.Matrix4().fromArray(a.matrix),inv=mat.clone().invert()
 const [l,b,r,t]=a.rect,verts=[],uv=[]
 const points=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mat))
 for(let i=0;i<(ix?.count||pos.count);i+=3){
  let poly=[0,1,2].map(k=>points[ix?ix.getX(i+k):i+k])
  const [u,v,w]=poly
  if((v.x-u.x)*(w.y-u.y)-(v.y-u.y)*(w.x-u.x)<=1e-10)continue
  for(const [axis,value,dir] of [['x',l,1],['x',r,-1],['y',b,1],['y',t,-1]]){
   const clipped=[]
   poly.forEach((p,j)=>{
    const q=poly[(j+1)%poly.length],f=(p[axis]-value)*dir,h=(q[axis]-value)*dir
    if(f>=0)clipped.push(p)
    if((f>=0)!==(h>=0))clipped.push(p.clone().lerp(q,f/(f-h)))
   })
   poly=clipped
  }
  for(let j=2;j<poly.length;j++)for(const p of [poly[0],poly[j-1],poly[j]]){
   uv.push(.5+((p.x-l)/(r-l)-.5)*100/a.zoom,.5+((p.y-b)/(t-b)-.5)*100/a.zoom)
   verts.push(...p.clone().applyMatrix4(inv).multiplyScalar(1+.00015*(index+1)).toArray())
  }
 }
 if(!verts.length)return null
 const out=new T.BufferGeometry()
 out.setAttribute('position',new T.Float32BufferAttribute(verts,3));out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));out.computeVertexNormals()
 return out
}
