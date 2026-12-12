import * as T from 'three'
import {loadModels,orient} from './material.js'
export async function renderer3D(canvas,context){
  const models=await loadModels()
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true})
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,500)
  const scene=new T.Scene()
  const ray=new T.Raycaster()
  camera.position.z=400
  const meshes=new Map()
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; void main(){float d=length(v);gl_FragColor=vec4(.018,.081,.16,.61*(1.-smoothstep(.19,1.,d)));}`
  })
  const shadeShape=new T.PlaneGeometry()
  models[0].material.transparent=true
  let unit,w,h
  return {
    resize(width,height,u,dpr){
      unit=u;w=width;h=height
      renderer.setPixelRatio(dpr); renderer.setSize(w,h,false)
      camera.left=0;camera.right=w/u;camera.top=h/u;camera.bottom=0;camera.updateProjectionMatrix()
    },
    draw(items){
      const active=new Set()
      for(let i=0;i<items.length;i++){
        const p=items[i],key=p.id+':'+p.type
        let pair=meshes.get(key)
        if(!pair){
          pair=[models[p.type].clone(),new T.Mesh(shadeShape,mat)]
          meshes.set(key,pair);scene.add(...pair)
        }
        const [m,shadow]=pair
        active.add(key)
        m.userData.id=p.id
        m.position.set(p.x/unit,(h-p.y)/unit,i*2.3)
        orient(m,p.type,p.flip,p.k,p.a,p.pitch,p.yaw)
        m.renderOrder=2*i+1
        shadow.renderOrder=2*i
        shadow.position.copy(m.position);shadow.position.x+=.045;shadow.position.y-=.29*p.k;shadow.position.z-=1.05
        shadow.scale.set(1.97*p.k,1.34*p.k,1)
      }
      for(const [key,pair] of meshes)if(!active.has(key)){scene.remove(...pair);meshes.delete(key)}
      renderer.render(scene,camera)
    },
    hit(x,y){
      ray.setFromCamera({x:x/w*2-1,y:1-y/h*2},camera)
      return ray.intersectObjects([...meshes.values()].map(pair=>pair[0]),false)[0]?.object.userData.id
    }
  }
}
