// All pitches stay in tune. Each strike gets a slightly different mechanical
// transient. Cache the longer pitched part so a fast roll stays inexpensive.
export function instrument(){
  let ctx,out,audible=true,starts=new WeakMap()
  const voices=new Map(),playing=new Set()
  let clicks=[],releases=[]
  function sample(seconds,fn){
    const sr=ctx.sampleRate
    const b=ctx.createBuffer(1,Math.ceil(seconds*sr),sr)
    const a=b.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=fn(i/sr)
    return b
  }
  function click(hz,peak){
    let last=0
    return sample(.052,t=>{
      const n=Math.random()*2-1
      const strike=(n-last*.63)*Math.exp(-t/.0027)
      last=n
      const p=2*Math.PI*t*hz
      const shell=(Math.sin(p)+.6*Math.sin(p*2.47)+.32*Math.sin(p*4.37))*Math.exp(-t/.007)
      return peak*(strike+.52*shell)*Math.min(t*8500,1)
    })
  }
  function tone(note){
    const key=note.hz+(note.bright?'bright':'warm')
    if(voices.has(key))return voices.get(key)
    const hz=note.hz
    const b=sample(.84,t=>{
      const p=2*Math.PI*hz*t
      const body=Math.sin(p)*Math.exp(-t/(note.bright?.137:.158))
      const upper=Math.sin(2*p+.21)*Math.exp(-t/.086)
      const bell=Math.sin(3.008*p)*Math.exp(-t/.063)
      const tap=Math.sin(4.17*p)*Math.exp(-t/.025)
      const env=Math.min(1,480*t)*Math.min(1,(.84-t)*30)
      return env*(.245*body+(note.bright?.131:.087)*upper+.044*bell+.042*tap)
    })
    voices.set(key,b)
    return b
  }
  function ready(){
    if(!window.AudioContext||!audible)return false
    if(!ctx){
      ctx=new AudioContext({latencyHint:'interactive'})
      const volume=ctx.createGain()
      volume.gain.value=.95
      // Soft limit chords without delaying the attack of a single note.
      const limit=ctx.createWaveShaper()
      limit.curve=Float32Array.from({length:4097},(_,i)=>Math.tanh((i/2048-1)*1.4)*.82)
      out=volume
      volume.connect(limit).connect(ctx.destination)
      clicks=[465,544,608,681].map(hz=>click(hz,.16))
      releases=[802,918,1036].map(hz=>click(hz,.108))
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
    return true
  }
  function hit(buffer,when){
    const source=ctx.createBufferSource()
    source.buffer=buffer
    source.connect(out)
    source.onended=()=>playing.delete(source)
    playing.add(source)
    source.start(when)
  }
  function play(note,down){
    try{
      if(!ready())return
      const now=ctx.currentTime
      if(down){
        starts.set(note,now)
        hit(tone(note),now)
        hit(clicks[Math.floor(Math.random()*clicks.length)],now)
      }else if(starts.has(note)){
        hit(releases[Math.floor(Math.random()*releases.length)],Math.max(now,starts.get(note)+.046))
        starts.delete(note)
      }
    }catch{/* A browser without audio can still play the visual instrument. */}
  }
  function silence(){
    for(const node of playing)node.stop()
    playing.clear()
    starts=new WeakMap()
  }
  return {play,silence,enable(on){audible=on;if(!on)silence()}}
}
