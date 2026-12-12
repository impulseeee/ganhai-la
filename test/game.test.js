import test from 'node:test'
import assert from 'node:assert/strict'
import {level,valid,swirl,phase,cleared,slots,undo,pick,shuffle,magnet} from '../src/game.js'
import {Sound} from '../src/sound.js'
test('a fresh level has whole triples, a reproducible layout, and at least one exposed triple',()=>{
 for(let i=1;i<=5000;i++){
   const s=level(i)
   assert.ok(valid(s),String(i))
   assert.deepEqual(s,level(i))
   if(i>1)assert.ok(s.pile.slice(-16).filter(p=>p.type===s.pile.at(-1).type).length>=3)
 }
})
test('clearing in threes, including late generated levels',()=>{
 for(const i of [1,2,3,8,23,99,1771,10101,235793,1e8,2**32+30]){
   const s=level(i)
   shuffle(s);swirl(s,-.842)
   while(s.pile.length){
    const type=s.pile[0].type
    const n=cleared(s)
    for(let j=1;j<=3;j++){
      pick(s,s.pile.find(p=>p.type===type).id)
      assert.ok(valid(JSON.parse(JSON.stringify(s))))
      assert.equal(s.tray.length,j%3)
    }
    assert.equal(cleared(s),n+1)
   }
   assert.equal(phase(s),'won')
   assert.equal(cleared(s),s.total)
 }
})
test('a match in slot 7 wins precedence over overflow',()=>{
 const s=level()
 for(const n of [0,1,2,3,4,0,0])pick(s,s.pile.find(p=>p.type===n).id)
 assert.equal(phase(s),'play')
 assert.equal(s.tray.length,4)
 assert.equal(cleared(s),1)
})
test('a full tray blocks picks, can be undone, and charges persist',()=>{
 const s=level()
 for(let i=0;i<7;i++)pick(s,s.pile.find(p=>p.type===i).id)
 assert.equal(phase(s),'lost');assert.equal(pick(s,s.pile[0].id),undefined)
 undo(s)
 assert.equal(phase(s),'play')
 assert.equal(s.charges[0],2)
 assert.equal(slots(s.tray).length,6)
 magnet(s)
 assert.equal(cleared(s),1)
 assert.equal(s.tray.length,5)
 assert.ok(valid(s))
})
test('magnet completes a pair first, then a single, then takes a full triple',()=>{
 const s=level(2),a=s.pile[0].type,b=s.pile.find(p=>p.type!==a).type
 for(const n of [a,b,b])pick(s,s.pile.find(p=>p.type===n).id)
 for(const n of [1,2,3])assert.equal(magnet(s).fromPool.length,n)
 assert.equal(magnet(s),undefined)
 assert.deepEqual(s.charges,[3,3,0])
 assert.ok(valid(s))
})
test('invalid saves are rejected',()=>{
 const s=level()
 s.pile.pop()
 assert.ok(!valid(s))
 assert.ok(!valid(null))
})
test('all 12 voices have unique frequency, sweep, envelope and timing signatures',()=>{
 const synth=new Sound(false)
 synth.unlock=()=>{}
 const sounds=new Set()
 for(let i=0;i<12;i++){
   const notes=[]
   synth.tone=(...args)=>notes.push(args)
   synth.toy(i)
   assert.ok(notes.length)
   sounds.add(JSON.stringify(notes))
 }
 assert.equal(sounds.size,12)
})
