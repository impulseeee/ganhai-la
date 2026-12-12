import {swirl,phase} from './game.js'
const tau=Math.PI*2
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
function spriteRenderer(canvas,atlas){
  const ctx=canvas.getContext('2d')
  const mask=document.createElement('canvas')
  mask.width=atlas.width;mask.height=atlas.height
  const c=mask.getContext('2d')
  c.drawImage(atlas,0,0)
  const pixels=c.getImageData(0,0,atlas.width,atlas.height).data
  const edge=atlas.width/4
  let unit,w,h,items
  const shade=document.createElement('canvas');shade.width=128;shade.height=128
  const brush=shade.getContext('2d'),grad=brush.createRadialGradient(64,64,9,64,64,64)
  grad.addColorStop(0,'rgba(6,18,44,.87)');grad.addColorStop(.53,'rgba(0,25,53,.58)');grad.addColorStop(1,'rgba(0,28,60,0)')
  brush.fillStyle=grad;brush.fillRect(0,0,128,128)
  return {
    resize(width,height,u,dpr){
      unit=u;w=width;h=height
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
      ctx.scale(dpr,dpr);ctx.imageSmoothingQuality='medium'
    },
    draw(points){
      items=points
      ctx.clearRect(0,0,w,h)
      for(const p of points){
        const v=unit*p.k
        ctx.globalAlpha=points.length>25?.74:1;ctx.drawImage(shade,p.x-v*.965,p.y-v*.342,v*2.04,v*1.47)
        ctx.globalAlpha=1;ctx.save()
        ctx.translate(p.x,p.y);ctx.rotate(-p.a);ctx.scale(p.flip,1)
        ctx.drawImage(atlas,(p.type%4)*edge,Math.floor(p.type/4)*edge,edge,edge,-v,-v,2*v,2*v)
        ctx.restore()
      }
    },
    hit(x,y){
      for(let i=items.length-1;i>=0;i--){
        const p=items[i],cos=Math.cos(p.a),sin=Math.sin(p.a)
        const dx=(x-p.x)/unit/p.k, dy=(y-p.y)/unit/p.k
        const u=(dx*cos-dy*sin)*p.flip*.5+.5,v=(dx*sin+dy*cos)*.5+.5
        if(u<0||u>=1||v<0||v>=1)continue
        const px=Math.floor((p.type%4+u)*edge),py=Math.floor((Math.floor(p.type/4)+v)*edge)
        if(pixels[(py*atlas.width+px)*4+3]>80)return p.id
      }
    }
  }
}
function limits(p,rx,ry,mobile){
  const nx=p.x/rx,ny=p.y/ry
  const r=Math.hypot(nx,ny)||.001
  // Leave room for the body, and allow a little overhang at the back of the pool.
  const bound=(mobile?.841:.881)-Math.abs(ny/r)*(mobile?.009:(ny>0?.133:.088))
  if(r>bound){p.x*=bound/r;p.y*=bound/r}
}
function settle(items,rx,ry,u,mobile){
  // Relax overlapping neighbours in the same layer. Neighbouring layers can occlude each other.
  const perLayer=Math.ceil(items.length/Math.ceil(items.length/25))
  for(let n=0;n<26;n++){
    for(let i=0;i<items.length;i++){
      const p=items[i]
      for(let j=i-1;j>=0&&Math.floor(i/perLayer)===Math.floor(j/perLayer);j--){
        const q=items[j], dx=p.x-q.x+.002,dy=(p.y-q.y)*1.22+.001
        const d=Math.sqrt(dx*dx+dy*dy)
        const target=u*.681*(p.k+q.k)
        if(d<target){
          const f=(target-d)*.44/d
          p.x+=dx*f;p.y+=dy*f*.82;q.x-=dx*f;q.y-=dy*f*.82
        }
      }
      limits(p,rx,ry,mobile)
    }
  }
}
export class Board{
  constructor(host,game,onPick,onSwirl){
    this.host=host
    this.game=game
    this.onPick=onPick;this.onSwirl=onSwirl
    this.points=[];this.frames=[];this.lastFrame=0
    this.canvas=host.querySelector('canvas')
  }
  async init(){
    const image=new Image();image.src='./art/toys.webp'
    await image.decode()
    const canvas3d=document.createElement('canvas')
    const gl=canvas3d.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
    const ext=gl?.getExtension('WEBGL_debug_renderer_info')
    const soft=ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
    if(gl&&!soft){
      try{
        const {renderer3D}=await import('./render3d.js')
        this.renderer=await renderer3D(canvas3d,gl)
        this.canvas.replaceWith(canvas3d);this.canvas=canvas3d
        canvas3d.addEventListener('webglcontextlost',e=>{
          e.preventDefault()
          const next=document.createElement('canvas')
          canvas3d.replaceWith(next);this.canvas=next
          this.renderer=spriteRenderer(next,image);this.resize()
        })
      }catch(e){console.warn('无法开启三维绘制，使用模型预渲染图',e)}
    }
    if(!this.renderer)this.renderer=spriteRenderer(this.canvas,image)
    this.resize()
    new ResizeObserver(()=>this.resize()).observe(this.host)
    this.input()
    requestAnimationFrame(this.tick)
  }
  resize(){
    const {width:w,height:h}=this.host.getBoundingClientRect()
    if(w<5||h<5)return
    this.mobile=matchMedia('(max-aspect-ratio: 10/11)').matches
    this.w=w;this.h=h
    this.cx=w*.5;this.cy=h*(this.mobile?.496:.447)
    this.rx=w*(this.mobile?.434:.387)
    this.ry=h*(this.mobile?.43:.371)
    this.unit=Math.sqrt(this.rx*this.ry)*(this.mobile?.265:.274)
    this.renderer.resize(w,h,this.unit,Math.min(2.35,Math.max(devicePixelRatio,1.65),2320/w))
    this.layout(true)
  }
  layout(immediate=false,mode=''){
    const old=new Map(this.frames.map(p=>[p.id,p]))
    const arr=this.game.pile
    const k=arr.length<=24?1:Math.max(.84,1-(arr.length-24)*.0026)
    this.points=arr.map((p,i)=>({
      ...p,x:p.x*this.rx,y:p.y*this.ry,
      k:k*(1-.075*Math.floor((arr.length-1-i)/25))*(.99+.039*Math.sin(p.id*27)),
      a:p.angle,yaw:Math.cos(p.id*8.2)*.1,pitch:Math.sin(p.id*2.4)*.072
    }))
    settle(this.points,this.rx,this.ry,this.unit,this.mobile)
    this.points.forEach(p=>{
      p.x+=this.cx;p.y+=this.cy;p.before=old.get(p.id)
    })
    this.start=performance.now()
    this.duration=immediate||reduced?0:mode==='shuffle'?520:mode==='swirl'?360:240
    this.spin=mode==='shuffle'
    this.hover=null;this.dirty=true;this.paint(this.start)
  }
  paint(now){
    const t=this.duration?clamp((now-this.start)/this.duration,0,1):1
    const ease=1-(1-t)**3
    const size=this.unit
    const amount=this.gesture?.amount||0
    this.frames=this.points.map(p=>{
      const q=p.before||p
      const a=Math.sin(p.id*2.41+now*.00153)
      const moving=!reduced&&this.points.length<65
      let x=q.x+(p.x-q.x)*ease, y=q.y+(p.y-q.y)*ease
      let angle=q.a+(p.a-q.a)*ease
      if(amount){
        const th=amount*(.65+.34*Math.cos(p.id*2.4)),dx=(x-this.cx)/this.rx,dy=(y-this.cy)/this.ry
        x=this.cx+(dx*Math.cos(th)-dy*Math.sin(th))*this.rx
        y=this.cy+(dy*Math.cos(th)+dx*Math.sin(th))*this.ry
        angle-=th*.4
      }
      const over=this.hover===p.id
      const lift=Math.sin(t*Math.PI)
      y+=(moving?a*.018:0)*size-(over?.05*size:0)
      if(this.spin)y-=lift*size*.36
      return {id:p.id,type:p.type,flip:p.flip,x,y,k:p.k*(over?1.064:1)*(p.before?1:.6+.4*ease),
        a:angle+(moving?a*.026:0)+(this.spin?lift*Math.sin(p.id*11)*.89:0),
        pitch:p.pitch+(moving?.038*a:0)+amount*.26,yaw:p.yaw+(over?.18:0)+lift*.52}
    })
    this.renderer.draw(this.frames)
    this.dirty=false;this.lastFrame=now
  }
  tick=now=>{
    if(!this.frozen&&(this.dirty||now-this.start<this.duration+60||(!reduced&&this.points.length<65&&now-this.lastFrame>45)))this.paint(now)
    requestAnimationFrame(this.tick)
  }
  center(id){
    const p=this.frames.find(p=>p.id===id),box=this.host.getBoundingClientRect()
    if(p)return {x:box.x+p.x,y:box.y+p.y}
  }
  input(){
    const h=this.host
    const xy=e=>{const r=h.getBoundingClientRect();return [e.clientX-r.x,e.clientY-r.y]}
    const hit=(x,y,touch)=>{
      const id=this.renderer.hit(x,y)
      if(id!=null||!touch)return id
      for(const [u,v] of [[4,0],[0,4],[-4,0],[0,-4]]){
        const k=this.renderer.hit(x+u,y+v)
        if(k!=null)return k
      }
    }
    h.addEventListener('pointerdown',e=>{
      if(e.button!==0||this.frozen||phase(this.game)!=='play'||this.gesture)return
      const [x,y]=xy(e)
      const r=Math.hypot((x-this.cx)/this.rx,(y-this.cy)/this.ry)
      if(r>1.28)return
      h.setPointerCapture(e.pointerId)
      this.gesture={x,y,id:hit(x,y,e.pointerType!=='mouse'),pid:e.pointerId,amount:0}
      this.hover=this.gesture.id;this.dirty=true
    })
    h.addEventListener('pointermove',e=>{
      if(this.frozen)return
      const [x,y]=xy(e),g=this.gesture
      if(g&&g.pid===e.pointerId){
        const dx=(x-g.x)/this.rx,dy=(y-g.y)/this.ry
        if(Math.hypot(x-g.x,y-g.y)>10||g.drag){
          g.drag=true;this.hover=null
          const cross=(g.x-this.cx)*dy/this.rx-(g.y-this.cy)*dx/this.ry
          g.amount=clamp((Math.abs(cross)>.16*Math.hypot(dx,dy)?Math.sign(cross):Math.sign(dx||dy))*Math.hypot(dx,dy)*1.81,-2,2)
          this.dirty=true
        }
      }else if(!g&&e.pointerType==='mouse'){
        this.hover=hit(x,y,false);this.dirty=true
        h.style.cursor=this.hover!=null?'pointer':'grab'
      }
    })
    h.addEventListener('pointerleave',()=>{this.hover=null;this.dirty=true})
    h.addEventListener('pointercancel',()=>{this.gesture=null;this.hover=null;this.dirty=true})
    h.addEventListener('pointerup',e=>{
      const g=this.gesture
      if(!g||g.pid!==e.pointerId)return
      this.gesture=null;this.hover=null;this.dirty=true
      if(this.frozen)return
      if(g.drag){swirl(this.game,Math.sign(g.amount||1)*Math.max(.52,Math.abs(g.amount)*1.24));this.onSwirl()}
      else if(g.id!=null)this.onPick(g.id)
    })
  }
}
