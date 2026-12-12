export const names=['小章鱼','扇贝','螃蟹','海龟','河豚','海星','蓝吊鱼','小丑鱼','水母','小海豹','鳐鱼','鱿鱼']
export const capacity=7
export const saveKey='ganhai:game:v1'
const first=[
 [0,451,238,.15],[1,615,222,-.071],[2,792,215,-.148],[3,993,220,.05],[4,1198,260,-.148],
 [5,310,310,.31],[6,583,335,-.149],[7,933,294,.16],[1,1137,364,-.092],[6,1287,391,.04,-1],
 [3,282,425,.065],[4,460,410,.176],[0,771,364,-.185],[5,899,420,.11],
 [7,618,470,-.215],[7,1021,490,.15],[2,1240,518,-.18],[2,348,539,.226],[1,515,547,-.161],
 [3,797,532,.033],[5,659,602,-.025],[4,886,624,.13],[0,1071,588,.13],
 [6,1027,389,-.14,-1]
]
export function random(seed){
  let a=seed|0
  return ()=>{
    a=(a+0x6D2B79F5)|0
    let t=Math.imul(a^a>>>15,1|a)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
}
function shuffled(a,rand){
  const b=[...a]
  for(let i=b.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    ;[b[i],b[j]]=[b[j],b[i]]
  }
  return b
}
// Each layer fills its own disk. A swipe rotates it and brings a new band to the surface.
function scatter(items,rand){
  const layerCount=Math.ceil(items.length/25)
  const length=Math.ceil(items.length/layerCount)
  let start=0
  while(start<items.length){
    const n=Math.min(length,items.length-start)
    const offset=rand()*6.28
    for(let j=0;j<n;j++){
      const r=.848*Math.sqrt((j+.35)/n),a=offset+2.39996*j
      const item=items[start+j]
      item.x=Math.cos(a)*r;item.y=Math.sin(a)*r
      item.angle=(rand()-.5)*1.12
      item.flip=rand()<.5?-1:1
    }
    start+=n
  }
  return items
}
export function level(n=1){
  const rand=random(Math.imul(n,171927)^Math.floor(n/4294967296)^7463214)
  const kinds=Math.min(12,8+Math.floor(n/2))
  const total=n===1?8:Math.min(30,8+Math.ceil(2.25*n))+Math.floor(rand()*Math.min(10,n))
  let pile
  if(n===1){
    pile=first.map(([type,x,y,angle,flip=1],id)=>({id,type,x:(x-791)/583,y:(y-415)/265,angle,flip}))
  }else{
    const groups=shuffled(Array.from({length:kinds},(_,i)=>i),rand)
    while(groups.length<total)groups.push(Math.floor(rand()*kinds))
    const types=shuffled(groups.flatMap(i=>[i,i,i]),rand)
    pile=scatter(types.map((type,id)=>({id,type})),rand)
    // Keep at least one immediately playable set on a fresh board.
    const t=pile.at(-1).type
    const target=[pile.length-5,pile.length-12]
    for(const j of target){
      if(pile[j].type===t)continue
      const i=pile.findIndex((p,k)=>p.type===t&&!target.includes(k))
      ;[pile[i].type,pile[j].type]=[pile[j].type,pile[i].type]
    }
  }
  return {level:n,total,pile,tray:[],charges:[3,3,3],moves:0}
}
export const cleared=s=>s.total-(s.pile.length+s.tray.length)/3
export const phase=s=>s.tray.length>=capacity?'lost':s.pile.length===0?'won':'play'
export function slots(tray){
  const keys=[...new Set(tray.map(p=>p.type))]
  return keys.flatMap(t=>tray.filter(p=>p.type===t))
}
export function pick(s,id){
  const i=s.pile.findIndex(p=>p.id===id)
  if(i<0||phase(s)!=='play')return
  const [p]=s.pile.splice(i,1)
  s.tray.push(p);s.moves++
  const match=s.tray.filter(t=>t.type===p.type)
  const index=slots(s.tray).indexOf(p)
  if(match.length===3)s.tray=s.tray.filter(t=>t.type!==p.type)
  return {item:p,index,match:match.length===3?match:[]}
}
export function undo(s){
  if(!s.tray.length||!s.charges[0])return
  const item=s.tray.pop()
  s.pile.push(item)
  s.moves++;s.charges[0]--
  return item
}
export function shuffle(s){
  if(!s.charges[1]||s.pile.length<2||phase(s)!=='play')return false
  const rand=random(s.level*92827+s.moves*92429+2108)
  s.pile=scatter(shuffled(s.pile,rand),rand)
  s.charges[1]--;s.moves++
  return true
}
export function magnet(s){
  if(!s.charges[2]||phase(s)!=='play')return
  const best=s.tray.find(t=>s.tray.filter(p=>p.type===t.type).length===2)||s.tray[0]||s.pile.at(-1)
  const inTray=s.tray.filter(t=>t.type===best.type)
  const fromPool=s.pile.filter(t=>t.type===best.type).slice(inTray.length-3)
  s.pile=s.pile.filter(t=>!fromPool.includes(t))
  s.tray=s.tray.filter(t=>!inTray.includes(t))
  s.charges[2]--;s.moves++
  return {fromPool,inTray}
}
export function swirl(s,amount){
  if(!s.pile.length||phase(s)!=='play')return
  for(let i=0;i<s.pile.length;i++){
    const p=s.pile[i],a=amount*(.65+.34*Math.cos(p.id*2.4))
    const x=p.x*Math.cos(a)-p.y*Math.sin(a),y=p.x*Math.sin(a)+p.y*Math.cos(a)
    const k=Math.max(1,Math.hypot(x,y)/.842)
    p.x=x/k;p.y=y/k;p.angle=.58*Math.sin(p.angle+amount*1.2+p.id*.26)
  }
  // Surface one band of buried pieces at a time.
  const shift=Math.min(11,Math.max(1,Math.floor(s.pile.length/2)))
  s.pile.push(...s.pile.splice(0,shift))
  s.moves++
}
export function valid(s){
  if(!s||!Number.isSafeInteger(s.level)||s.level<1||!Number.isInteger(s.total)||s.total!==level(s.level).total)return false
  if(!Array.isArray(s.pile)||!Array.isArray(s.tray)||s.tray.length>7||s.pile.length+s.tray.length>s.total*3)return false
  if(!Number.isSafeInteger(s.moves)||s.moves<0||!Array.isArray(s.charges)||s.charges.length!==3||!s.charges.every(c=>Number.isInteger(c)&&c>=0&&c<=3))return false
  const ids=new Set(),counts=names.map(()=>0),trayCounts=[...counts]
  for(const p of [...s.tray,...s.pile]){
    if(!p||![p.x,p.y,p.angle].every(Number.isFinite)||Math.hypot(p.x,p.y)>1.1||![1,-1].includes(p.flip)||!Number.isInteger(p.id)||p.id<0||p.id>=s.total*3||ids.has(p.id)||!Number.isInteger(p.type)||!names[p.type])return false
    ids.add(p.id);counts[p.type]++
  }
  for(const p of s.tray)trayCounts[p.type]++
  return counts.every(n=>n%3===0)&&trayCounts.every(n=>n<3)
}
