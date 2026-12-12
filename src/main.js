import {level,saveKey,valid,capacity,cleared,phase,names,slots,pick,undo,magnet,shuffle} from './game.js'
import {Sound} from './sound.js'
import {Board} from './board.js'

const $=s=>document.querySelector(s)
const modal=$('#modal')
const powers=Array.from(document.querySelectorAll('.powers button'))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let timer,saveFailure=false,muted=false,game
try{
  const snapshot=JSON.parse(localStorage.getItem(saveKey))
  game=valid(snapshot?.game)?snapshot.game:level()
  muted=!!snapshot?.muted
}catch{game=level()}
const sound=new Sound(muted)
const board=new Board($('#pool'),game,select,()=>{
  sound.event('swirl')
  commit('swirl')
})
const cells=Array.from({length:capacity},(_,i)=>{
  const cell=document.createElement('div')
  cell.className='slot';cell.setAttribute('role','listitem')
  $('.inset').append(cell)
  return cell
})
for(let i=0;i<17;i++){
  const b=document.createElement('i'),a=i*2.4
  b.style.cssText='left:'+(50+Math.cos(a)*(23+i%14))+'%;top:'+(47+Math.sin(a)*(19+i%13))+'%;animation-delay:-'+(i*.37)+'s;width:'+(i%4*.22+.56)+'%'
  $('.ripples').append(b)
}
function save(){
  try{
    localStorage.setItem(saveKey,JSON.stringify({game,muted:sound.muted}))
    saveFailure=false
  }catch{
    if(!saveFailure)toast('浏览器无法保存，退出前请勿关闭页面')
    saveFailure=true
  }
}
function toast(message){
  clearTimeout(timer)
  $('#toast').textContent=message;$('#toast').classList.add('show')
  timer=setTimeout(()=>$('#toast').classList.remove('show'),1740)
}
function toy(p){
  const node=document.createElement('i')
  node.className='toy'
  node.style.backgroundPosition=(p.type%4)*100/3+'% '+Math.floor(p.type/4)*50+'%'
  return node
}
function ui(){
  const text='第 '+game.level+' 关'
  $('#stage').textContent=text;$('#stage').dataset.text=text
  $('#stage').style.fontSize=game.level>999?'calc(4.52 * var(--sz))':''
  $('#count').textContent=cleared(game)+' / '+game.total
  $('#fill').style.width=100*cleared(game)/game.total+'%'
  $('#meter').setAttribute('aria-valuenow',cleared(game))
  $('#meter').setAttribute('aria-valuemax',game.total)
  const items=slots(game.tray)
  cells.forEach((c,i)=>{
    const p=items[i]
    c.setAttribute('aria-label',p?names[p.type]:'空格')
    c.replaceChildren()
    if(p)c.append(toy(p))
  })
  powers.forEach((b,i)=>{
    b.querySelector('b').textContent=game.charges[i]
    b.classList.toggle('empty',!game.charges[i])
    b.setAttribute('aria-label',b.querySelector('span').textContent+'，剩余 '+game.charges[i]+' 次')
  })
  const b=$('#sound')
  b.classList.toggle('muted',sound.muted)
  b.title=sound.muted?'开启音效':'关闭音效'
  b.setAttribute('aria-label',b.title)
}
function center(elem){
  const r=elem.getBoundingClientRect()
  return {x:r.x+r.width/2,y:r.y+r.height/2}
}
function fly(p,from,to,back=false){
  if(reduced||!from||!to)return
  const elem=toy(p),size=board.unit*2
  const end=cells[0].offsetWidth*1.16/size
  elem.style.width=elem.style.height=size+'px'
  $('#effects').append(elem)
  const loc=(x,y,k,angle)=>'translate('+(x-size/2)+'px,'+(y-size/2)+'px) scale('+k+') rotate('+angle+'deg)'
  elem.animate([
    {transform:loc(from.x,from.y,back?end:1,0)},
    {transform:loc((from.x+to.x)*.5,(from.y+to.y)*.5-size*.39,.88,-17),offset:.43},
    {transform:loc(to.x,to.y,back?1:end,0)}
  ],{duration:287,easing:'cubic-bezier(.23,.54,.3,1)'}).onfinish=()=>elem.remove()
}
function splash(at){
  if(!at||reduced)return
  const r=board.unit
  const el=document.createElement('i')
  el.className='splash'
  el.style.cssText='width:'+r*2+'px;left:'+(at.x-r)+'px;top:'+(at.y-r)+'px'
  $('#effects').append(el)
  el.animate([{transform:'scale(.28,.18)',opacity:.9},{transform:'scale(1.08,.65)',opacity:0}],{duration:395,easing:'ease-out'}).onfinish=()=>el.remove()
}
function pop(at){
  if(reduced)return
  const colors=['#fffceb','#ffbb12','#ff8157','#21e7ff','#fff9a3','#71f09d']
  const span=Math.min(innerWidth,innerHeight)*.15
  for(let i=0;i<19;i++){
    const node=document.createElement('i')
    const x=Math.cos(i*2.4)*span*(Math.random()*.81+.25),y=Math.sin(i*2.4)*span*(Math.random()*.62+.45)
    const size=(Math.random()*7+5)
    node.className='spark'
    node.style.cssText='left:'+at.x+'px;top:'+at.y+'px;width:'+size+'px;height:'+size+'px;background:'+colors[i%colors.length]+';box-shadow:0 0 5px #fff7'
    $('#effects').append(node)
    node.animate([{transform:'scale(.3)'},{transform:'translate('+x*.69+'px,'+(y*.8-15)+'px) scale(1)'},{transform:'translate('+x+'px,'+(y+40)+'px) scale(.1)',opacity:0}],{duration:526,easing:'ease-out'}).onfinish=()=>node.remove()
  }
}
let finishTimer
function commit(mode=''){
  save();ui();board.layout(false,mode)
  clearTimeout(finishTimer)
  const result=phase(game)
  if(result!=='play'){
    board.frozen=true
    finishTimer=setTimeout(()=>{sound.event(result==='won'?'win':'lost');panel(result)},570)
  }
}
function matchFx(at){
  setTimeout(()=>{
    pop(at)
    sound.event('match')
    if(!reduced)$('#meter img').animate([{transform:'scale(1)'},{transform:'scale(1.41) rotate(-18deg)'},{transform:'scale(1)'}],{duration:410})
  },246)
}
function select(id){
  const p=pick(game,id)
  if(!p)return
  sound.toy(p.item.type)
  const from=board.center(id),to=center(cells[p.index])
  splash(from);fly(p.item,from,to)
  if(p.match.length){
    p.match.slice(0,2).forEach((item,i)=>fly(item,center(cells[p.index+i-2]),to))
    matchFx(to)
  }
  commit()
  if(!p.match.length){
    const icon=cells[p.index].firstChild
    if(!reduced&&icon)icon.animate([{opacity:0},{opacity:0,offset:.62},{opacity:1,transform:'scale(1.16)',offset:.84},{transform:'scale(1)'}],310)
  }
}
function useUndo(){
  const index=slots(game.tray).indexOf(game.tray.at(-1))
  const p=undo(game)
  if(!p){toast('收集槽里还没有物品');return}
  sound.event('undo')
  commit()
  fly(p,center(cells[index]),board.center(p.id),true)
}
powers.forEach((b,i)=>b.onclick=()=>{
  if(board.frozen||phase(game)!=='play')return
  if(!game.charges[i])return toast('本关道具已用完')
  if(i===0)useUndo()
  if(i===1){
    if(!shuffle(game))return toast('只剩一件，直接收集吧')
    sound.event('swirl');commit('shuffle')
  }
  if(i===2){
    const before=slots(game.tray)
    const {fromPool,inTray}=magnet(game)
    const dest=center(cells[inTray.length?before.indexOf(inTray[0]):3])
    fromPool.forEach(p=>fly(p,board.center(p.id),dest))
    inTray.forEach(p=>fly(p,center(cells[before.indexOf(p)]),dest))
    sound.event('magnet')
    matchFx(dest);commit()
  }
})
$('#sound').onclick=()=>{
  sound.muted=!sound.muted
  if(sound.muted)sound.ctx?.suspend().catch(()=>{})
  else sound.event('click')
  save();ui()
}
function resume(){
  modal.close();board.frozen=false;board.dirty=true
}
function start(n){
  Object.assign(game,level(n));resume();commit()
}
function panel(type){
  board.frozen=true;board.gesture=null;board.hover=null
  const button=(label,action,tone='blue')=>'<button class="'+tone+'" data-do="'+action+'">'+label+'</button>'
  let title,body
  if(type==='pause'){
    title='游戏暂停'
    body='<p>点击收集，凑齐三个相同的就能消除。<br>滑动水面翻找，别让七个格子装满！</p>'+
     '<p class="hint">撤回最近一件 · 打乱水盆 · 吸取一组</p>'+
     button('继续赶海','resume','green')+
     button('重新开始本关','confirm','gold')+
     '<p class="hint">'+(saveFailure?'无法写入本机存档':'第 '+game.level+' 关进度已自动保存在本机')+'</p>'+
     (location.protocol==='file:'?'':'<section><a href="./ganhai.html" download="赶海啦.html">下载离线版</a><a href="./ganhai-source.zip" download="赶海啦-源码.zip">下载源码</a></section>')
  }else if(type==='confirm'){
    title='重新开始本关？'
    body='<p>当前收集进度会清空，所有道具恢复为三次。</p><section>'+button('返回','pause')+button('重新开始','restart','gold')+'</section>'
  }else if(type==='won'){
    title='满载而归！'
    body='<p>第 '+game.level+' 关完成，收集了 '+game.total+' 组宝贝。</p>'+button('下一关','next','green')
  }else{
    title='收集槽满啦'
    body='<p>本关已消除 '+cleared(game)+' / '+game.total+' 组。<br>优先凑齐同类，给新伙伴留个位置。</p>'+
      (game.charges[0]?button('撤回一步，继续','undo','green'):'')+button('重试本关','restart','gold')
  }
  modal.innerHTML=(type==='won'?'<img class="star" src="./art/star.webp" alt="">':'')+'<h2 id="dialog-title">'+title+'</h2>'+body
  modal.dataset.panel=type
  if(!modal.open)modal.showModal()
  modal.querySelector('button').focus()
  if(type==='won'&&!reduced){
    const star=modal.querySelector('.star')
    star.animate([{transform:'rotate(-40deg) scale(.1)'},{transform:'rotate(20deg) scale(1.2)',offset:.76},{transform:'rotate(0deg)'}],{duration:585,easing:'ease-out'})
  }
}
modal.onclick=e=>{
  const action=e.target.closest('button')?.dataset.do
  if(!action)return
  sound.event('click')
  if(action==='resume')resume()
  if(action==='undo'){resume();useUndo()}
  if(action==='next')start(game.level+1)
  if(action==='restart')start(game.level)
  if(action==='pause'||action==='confirm')panel(action)
}
$('#pause').onclick=()=>{
  if(phase(game)==='play'){sound.event('click');panel('pause')}
}
modal.addEventListener('cancel',e=>{
  e.preventDefault()
  if(modal.dataset.panel==='confirm')panel('pause')
  else if(phase(game)==='play')resume()
})
document.addEventListener('keydown',e=>{
  if(modal.open||e.repeat)return
  if(e.code==='Escape')$('#pause').click()
  if(['Digit1','Digit2','Digit3'].includes(e.code))powers[Number(e.key)-1]?.click()
})
document.addEventListener('pointerdown',()=>sound.unlock(),{passive:true})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)sound.ctx?.suspend().catch(()=>{})
})
ui()
await board.init()
if(phase(game)!=='play')panel(phase(game))
