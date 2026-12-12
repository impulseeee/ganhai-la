// Each animal has a separate synthesizer patch: envelope, pitch sweep, harmonics and timing.
const voices=[
  play=>{play(329,700,.11);play(500,890,.126,.081);play(370,610,.12,.165)},
  play=>{play(1174,1174,.44,0,'sine',.6);play(1760,1760,.38,.077,'sine',.46);play(2355,2349,.21,0,'sine',.21)},
  play=>{for(const d of [0,.082]){play(775,110,.064,d,'triangle');play(1780,610,.03,d,'sine',.47)}},
  play=>{play(204,132,.23,0,'triangle',.95);play(412,237,.19,.06,'sine',.53)},
  play=>{play(237,850,.118,0,'sine');play(850,358,.15,.098,'sine',.84)},
  play=>{for(const [i,n] of [784,988,1318].entries())play(n,n+11,.177,.057*i,'sine',.64)},
  play=>{play(1280,590,.073);play(772,1404,.113,.062,'triangle',.67)},
  play=>{play(523,492,.114,0,'triangle');play(659,622,.13,.083,'triangle',.8)},
  play=>{for(let i=0;i<4;i++)play(1122-133*i,445,.158,.056*i,'sine',.53)},
  play=>{play(277,508,.168,0,'triangle');play(580,345,.122,.116);play(965,666,.09,.103,'sine',.36)},
  play=>{play(196,524,.287,0,'sine');play(294,786,.288,.013,'triangle',.46)},
  play=>{for(let i=0;i<3;i++)play(430+109*i,183,.074,.074*i,'triangle',.86)}
]
export class Sound{
  constructor(muted){this.muted=muted}
  unlock(){
    if(this.muted)return
    try{
      if(!this.ctx){
        this.ctx=new AudioContext()
        const out=this.ctx.createDynamicsCompressor()
        out.connect(this.ctx.destination);this.out=out
      }
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
    }catch{}
  }
  tone=(start,end,len,delay=0,wave='sine',gain=1)=>{
    if(this.muted||!this.ctx)return
    const c=this.ctx,t=c.currentTime+delay
    const osc=c.createOscillator(),env=c.createGain()
    osc.type=wave;osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+len)
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.178*gain,t+.006)
    env.gain.exponentialRampToValueAtTime(.0001,t+len)
    osc.connect(env);env.connect(this.out);osc.start(t);osc.stop(t+len+.01)
  }
  toy(i){this.unlock();voices[i](this.tone)}
  event(type){
    this.unlock()
    const p=this.tone
    switch(type){
      case 'match': [660,880,1320].forEach((n,i)=>p(n,n*1.012,.256,i*.046,'sine',.71));break
      case 'win':[523,659,784,1046,1318,1568].forEach((n,i)=>p(n,n,.47,i*.088,'triangle',.79));break
      case 'lost':[392,349,293,246].forEach((n,i)=>p(n,n*.95,.295,i*.119,'triangle',.68));break
      case 'swirl':for(let i=0;i<7;i++)p(227+Math.random()*300,822,.141,i*.039,'sine',.39);break
      case 'magnet':p(142,1300,.32,0,'triangle',.84);break
      case 'undo':p(844,353,.16);break
      default:p(524,831,.095)
    }
  }
}
