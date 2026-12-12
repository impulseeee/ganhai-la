import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sqrt,sin,cos,abs,pow,max,min}=Math, tau=2*PI
const rgb=c=>new T.Color(c).convertLinearToSRGB()
const sides=[-1,1], black=0x240f21, blush=0xff7870, butter=0xffcf12
let bits
function add(g,c,p=[0,0,0],rot=[0,0,0]){
  g.deleteAttribute('uv')
  const a=g.attributes.position, colors=[]
  const base=typeof c==='function'?null:rgb(c)
  for(let i=0;i<a.count;i++){
    const k=base||rgb(c(a.getX(i),a.getY(i),a.getZ(i)))
    colors.push(k.r,k.g,k.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.rotateX(rot[0]||0);g.rotateY(rot[1]||0);g.rotateZ(rot[2]||0);g.translate(...p)
  const mapped=typeof c==='function'&&c.pattern
  // Pattern space follows the mesh, even when it is mirrored or tilted.
  const tex=new Float32Array(a.count*4)
  if(mapped)for(let i=0;i<a.count;i++)tex.set([a.getX(i)-p[0],a.getY(i)-p[1],a.getZ(i)-p[2],c.pattern],i*4)
  g.setAttribute('paint', new T.Float32BufferAttribute(tex,4))
  bits.push(g)
  return g
}
function sphere(c,x,y,z,a,b=a,d=a,rz=0,ry=0,rx=0,res=0){
  const n=res||(max(a,b,d)>.32?36:max(a,b,d)>.12?22:14)
  return add(new T.SphereGeometry(1,n,Math.ceil(n*.67)).scale(a,b,d),c,[x,y,z],[rx,ry,rz])
}
function tube(c,pts,r,radial=10,steps=15){
  const line=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
  const g=new T.TubeGeometry(line,steps,1,radial,false), pos=g.attributes.position
  for(let i=0;i<=steps;i++){
    const t=i/steps,rad=typeof r==='function'?r(t):r, center=line.getPointAt(t)
    for(let j=0;j<=radial;j++){
      const idx=i*(radial+1)+j
      const v=new T.Vector3().fromBufferAttribute(pos,idx).sub(center).multiplyScalar(rad).add(center)
      pos.setXYZ(idx,v.x,v.y,v.z)
    }
  }
  g.computeVertexNormals()
  add(g,c)
  for(const d of [0,1]){
    const pt=pts[d?pts.length-1:0]
    sphere(c,...pt,typeof r==='function'?r(d):r)
  }
}
function surface(c,w,h,f){
  const v=[],id=[]
  for(let i=0;i<=h;i++)for(let j=0;j<=w;j++){
    v.push(...f(j/w,i/h))
    if(i&&j){const a=i*(w+1)+j;id.push(a-w-2,a-w-1,a,a,a-1,a-w-2)}
  }
  const g=new T.BufferGeometry()
  g.setIndex(id);g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  const smooth=mergeVertices(g);smooth.computeVertexNormals()
  return add(smooth,c)
}
function transform(fn,p,r=[0,0,0],scale=1){
  let i=bits.length; fn()
  for(;i<bits.length;i++)bits[i].scale(scale,scale,scale).rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]).translate(...p)
}
function eye(x,y,z,r=.065){
  sphere(black,x,y,z,r,r*1.13,r*.85)
  sphere(0xffffff,x-r*.23,y+r*.39,z+r*.72,r*.265)
  sphere(0xffeada,x+r*.39,y-r*.31,z+r*.73,r*.115)
}
function smile(x,y,z,s=1,open=false){
  if(open){
    sphere(0x501323,x,y,z,.108*s,.075*s,.041*s)
    sphere(0xff5141,x,y-.036*s,z+.022*s,.071*s,.038*s,.031*s)
  }else tube(black,[[x-.089*s,y+.019*s,z-.004],[x-.054*s,y-.022*s,z],[x,y-.036*s,z],[x+.054*s,y-.022*s,z],[x+.089*s,y+.019*s,z-.004]],.017*s,8,10)
}
function face(x,y,z,spread=.2,dz=.04,scale=1,cheek=blush,open=false){
  for(const s of sides){
    eye(x+spread*s,y,z,.061*scale)
    if(cheek)sphere(cheek,x+(spread+.047*scale)*s,y-.098*scale,z-.032*scale,.063*scale,.035*scale,.024*scale,0,s*.35)
  }
  smile(x,y-.067*scale,z+dz,scale,open)
}
function octopus(){
  const c=0xff689b
  for(let i=0;i<8;i++){
    const a=(i+.5)*PI/4,xx=sin(a), zz=cos(a)
    transform(()=>{
      tube(c,[[0,-.06,.16],[0,-.255,.335],[.025,-.35,.54],[.055,-.32,.68],[.063,-.23,.738]],t=>.16-.066*t,16)
      for(let j=0;j<2;j++){
        sphere(0xffdeb2,.056,-.409+j*.111,.72+j*.08,.063,.061,.047)
        sphere(0xffac83,.056,-.423+j*.108,.759+j*.08,.032,.032,.018)
      }
    },[0,0,0],[0,a,0])
  }
  sphere(c,0,.153,0,.55,.514,.526)
  face(0,.151,.479,.21,.039,1.04,0xff5966)
  for(let j=0;j<3;j++)sphere(0xffb2c7,.26+j*.055,.47-j*.06,.32,.029-j*.004)
}
function starfish(){
  const c=0xff8d19
  // A continuous double-sided round five-lobed cushion
  surface((x,y,z)=>z<-.08?0xffbe47:c,120,36,(u,v)=>{
    const a=tau*u,t=PI*v, l=sin(t),f=pow((1+cos(5*a))*.5,2.3)
    const r=l*(.44+.377*f)
    return [r*sin(a),r*cos(a),.26*cos(t)*(1-.32*f*l*l)]
  })
  for(let i=0;i<5;i++){
    const a=tau*i/5
    for(let j=0;j<3;j++){
      const r=.365+j*.144
      sphere(0xffcf5c,r*sin(a),r*cos(a),.26*sqrt(1-(r/.817)**2)*(1-.32*(r/.817)**2),.047-j*.006)
    }
  }
  face(0,.043,.24,.178,.018,.88,0xff6033)
}
function shell(){
  const purple=0xb76af9
  const ridge=a=>.5+.5*cos(18*a)
  surface((x,y,z)=>z<-.05?0x994be2:y<-.44?0xe5aeff:purple,144,30,(u,v)=>{
    const a=(u-.5)*2.445,t=tau*v
    const r=(1.137+.055*ridge(a))*(.5-.5*cos(t))*(1-.22*(a/1.222)**2)
    return [sin(a)*r,cos(a)*r-.551,.241*sin(t)*(.9+.18*ridge(a))]
  })
  for(const s of sides)sphere(0xc785fb,s*.203,-.47,-.024,.184,.095,.085,s*.32)
  face(0,-.145,.239,.205,.031,.94,0xff7aa3)
}
function bubbles(c,s){
  for(let i=0;i<4;i++){
    const a=-.48+i*.28
    sphere(c,s*.427,.43*sin(a)+.11,.4*cos(a),.034)
  }
}
function puffer(){
  sphere((x,y)=>y<-.102?0xffedbb:0xffc808,0,0,0,.65,.596,.592,0,0,0,56)
  for(const s of sides){
    sphere(0xffb312,.628*s,-.072,.06,.18,.20,.095,.18*s)
    for(let j=-1;j<=1;j++)sphere(0xffdf26,.696*s,-.08+j*.072,.14,.095,.018,.021,j*s*.55)
  }
  for(let i=0;i<10;i++){
    const a=PI*(i-1)/7
    if(sin(a)<-.55)continue
    const x=cos(a),y=sin(a)
    const g=new T.ConeGeometry(.093,.169,16)
    add(g,0xffbc0c,[x*.652,y*.596,.09],[.23,0,a-PI/2])
    sphere(0xffbd06,x*.698,y*.648,.102,.034)
  }
  for(const s of sides){
    for(const [x,y,r] of [[.49,.126,.059],[.341,.324,.068],[.126,.42,.057],[.492,-.207,.046],[.317,-.327,.052],[.106,-.428,.044]]){
      const z=.59*sqrt(1-(x/.65)**2-(y/.596)**2)
      sphere(y>0?0xffb10b:0xfffcdd,x*s,y,z,r)
    }
  }
  face(0,.064,.563,.227,.026,1.05,0xff9040,true)
}
function crab(){
  const c=0xff4224
  for(const s of sides){
    for(let j=0;j<3;j++){
      const a=.04-j*.114,xx=.77-.042*j
      tube(0xf33516,[[s*.36,a-.14,-.049],[s*(xx-.12),a-.091-j*.038,.025],[s*(xx-.051),a-.13-j*.049,.103],[s*xx,a-.23-j*.049,.123]],t=>.079-.043*t*t)
    }
    sphere(c,s*.479,.066,0,.087,.235,.099,-s*.71)
    transform(()=>{
      sphere(c,0,0,0,.218,.21,.158)
      tube(c,[[0,.04,0],[.057*s,.157,.006],[.049*s,.245,.01],[-.066*s,.315,.012]],t=>.14-.115*pow(t,2.1))
      tube(0xff5426,[[-.085*s,.059,.041],[-.153*s,.118,.063],[-.176*s,.22,.049]],t=>.102-.085*t*t)
    },[s*.622,.269,.043],[0,0,.39*s])
    sphere(c,s*.214,.145,.097,.092,.178,.088,-s*.22)
    sphere(0xff4920,s*.235,.235,.145,.117)
    eye(.235*s,.245,.229,.089)
    sphere(0xff9580,.306*s,-.047,.267,.068,.038,.024,0,.39*s)
  }
  sphere((x,y)=>y<-.192?0xff8931:0xff4a22,0,-.13,.041,.526,.353,.303)
  smile(0,.008,.329,1.19)
}
function turtle(){
  const c=0xa0dc37
  for(const s of sides){
    for(const z of [-1,1]){
      sphere(c,-.11+s*.37,-.171,z*.35,.148,.123,s===1?.345:.235,.15,-s*z*.5,.18*z)
    }
  }
  sphere(0xffda6b,-.134,-.049,0,.575,.237,.474)
  const shellPattern=()=>0x51bf32
  shellPattern.pattern=3
  sphere(shellPattern,-.135,.022,0,.608,.421,.515,0,0,0,48)
  sphere(0x86d83b,-.134,.005,0,.639,.11,.545)
    sphere(c,.465,.055,.225,.324,.29,.302)
  face(.494,.116,.503,.132,.026,.811,0xff963c)
  for(const s of sides)sphere(0x83c72a,.402+s*.094,.2,.365,.033)
  sphere(c,-.657,-.056,0,.217,.071,.08,-.06)
}
function fish(clown){
  const c=clown?0xff7610:0x1353fa,fin=clown?0xff7718:butter
  const dark=clown?0x4c221c:0x1243da
  const band=()=>c
  band.pattern=clown?1:2
  sphere(dark,-.606,.015,0,.223,.30,.089,-.12)
  sphere(fin,-.581,.015,0,.201,.288,.105,-.12)
  for(let j=-2;j<=2;j++)sphere(clown?0xff9332:0xffe443,-.633,.008+j*.08,.088,.102,.014,.022,-.26*j)
  for(const s of sides){
    sphere(dark,-.005,.294*s,0,.451,.178,.091,-s*.23)
    sphere(fin,-.005,.282*s,.008,.429,.176,.103,-s*.23)
  }
  sphere(band,.053,0,0,.626,.436,.407,0,0,0,48)
  for(const s of sides){
    sphere(dark,-.094,-.061,.359*s,.206,.125,.064,-.32)
    sphere(fin,-.079,-.058,.371*s,.198,.115,.078,-.32)
    for(let j=-1;j<=1;j++)sphere(clown?0xff9842:0xffe150,-.139,-.047+j*.05,.439*s,.093,.014,.013,-.32-j*.282)
  }
  eye(.416,.046,.311,.067)
  eye(.642,.046,-.108,.051)
  sphere(clown?0xff5950:0xc293ec,.4,-.06,.337,.062,.034,.023,0,.46)
  transform(()=>smile(0,0,0,.912,clown),[.587,-.055,.216],[0,.842,.07])
}
function jelly(){
  for(let j=0;j<5;j++){
    const x=(j-2)*.169
    tube(j%2?0xc386fd:0xff9bdf,[[x,.048,.12],[x-.064,-.143,.12],[x+.021,-.346,.099],[x-.05,-.559+abs(x)*.31,.16]],t=>.067-.028*t)
  }
  for(let j=0;j<7;j++)sphere(0xffb7f4,.154*(j-3),-.033,.179,.106,.116,.114)
  sphere(0xf15adb,0,.196,0,.567,.423,.449)
  face(0,.175,.413,.212,.029,.998,0xff7281)
  for(let j=0;j<4;j++)sphere(0xffbcf6,(j-2)*.095,.484-abs(j-2)*.016,.311,.029)
}
function seal(){
  const c=0xfff8ec
  for(const s of sides){
    sphere(0xd9edfd,.518*s,-.23,-.01,.153,.276,.126,.92*s)
    for(let j=0;j<3;j++)tube(0x644647,[[.295*s,-.1-j*.049,.38],[.534*s,-.06-j*.094,.322]],.009)
  }
  sphere(c,0,0,0,.606,.541,.466)
  for(const s of sides){
    eye(.248*s,.044,.431,.071)
    sphere(0xff968f,.32*s,-.073,.403,.071,.037,.026)
    sphere(0xffe3c3,.072*s,-.106,.45,.117,.088,.068)
  }
  sphere(0x301e27,0,-.055,.51,.069,.044,.047)
  smile(0,-.17,.467,.713)
}
function ray(){
  sphere(0x5055ba,0,0,0,.412,.394,.295)
  for(const s of sides){
    tube(0x5c63bd,[[.197*s,.022,0],[.47*s,.038,-.042],[.666*s,.146,.023],[.813*s,.313,.05]],t=>.275*pow(1-t,1.4)+.022,18)
    sphere(0x8fc3fe,.145*s,.277,.069,.119,.198,.104,-s*.38)
    for(let j=0;j<3;j++)sphere(0xa1bbff,(.38+j*.071)*s,.144-j*.03,.19-j*.023,.032)
  }
  tube(0x545cba,[[0,-.263,0],[.021,-.451,0],[.186,-.615,.02],[.291,-.583,.05]],t=>.084-.065*t)
  face(0,.035,.28,.168,.017,.834,0xff96b8)
}
function squid(){
  for(const s of sides)sphere(0xcc3136,s*.221,.287,0,.16,.346,.132,s*.55)
  for(let i=-2;i<=2;i++){
    const x=i*.125
    tube(0xff673a,[[x,-.124,0],[x*1.17,-.374,.031],[x*1.33,-.55+abs(x)*.32,.099]],t=>.096-.035*t)
  }
  sphere(0xff673a,0,.089,0,.394,.521,.319)
  face(0,-.021,.281,.167,.024,.899,0xffc396)
  for(let i=0;i<3;i++)sphere(0xffad74,(i-1)*.092,.364,.264,.031)
}
const makers=[octopus,shell,crab,turtle,puffer,starfish,()=>fish(false),()=>fish(true),jelly,seal,ray,squid]
export function buildModel(i){
  bits=[]
  makers[i]()
  const geo=mergeGeometries(bits)
  for(const b of bits)b.dispose()
  bits=null
  geo.computeBoundingBox()
  const mid=geo.boundingBox.getCenter(new T.Vector3())
  geo.translate(-mid.x,-mid.y,-mid.z)
  return geo
}
