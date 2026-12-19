// Only pad indexes and their offsets live in this tab. The beginning of a
// loop is the first note, so there is no count-in or microphone access.
export function looper(trigger,report){
  const toggle=document.querySelector('#loop')
  const clear=document.querySelector('#clear')
  const text=toggle.querySelector('span')
  const labels={idle:'Make a loop',armed:'Cancel',recording:'Loop it',playing:'Stop loop',saved:'Play loop'}
  let state='idle',notes=[],start=0,period=0,timer,limit
  function show(next){
    state=next
    text.textContent=labels[state]
    toggle.dataset.state=state
    clear.hidden=state!=='playing'&&state!=='saved'
    report()
  }
  function play(){
    if(!notes.length)return
    clearTimeout(limit)
    show('playing')
    let i=0,cycle=performance.now()
    function tick(){
      if(state!=='playing')return
      const now=performance.now()
      if(now-cycle>period)cycle+=Math.floor((now-cycle)/period)*period
      while(cycle+notes[i].at<=now+1){
        if(now-cycle-notes[i].at<120)trigger(notes[i].index)
        if(++i===notes.length){cycle+=period;i=0}
      }
      timer=setTimeout(tick,Math.max(1,cycle+notes[i].at-performance.now()))
    }
    tick()
  }
  function finish(){
    if(!notes.length)return
    period=Math.max(260,performance.now()-start,notes.at(-1).at+36)
    play()
  }
  function add(index){
    if(state==='armed'){
      start=performance.now()
      notes=[{index,at:0}]
      show('recording')
      limit=setTimeout(finish,30000)
    }else if(state==='recording'){
      notes.push({index,at:performance.now()-start})
      if(notes.length>=512)finish()
    }
  }
  function reset(){
    clearTimeout(timer);clearTimeout(limit)
    notes=[]
    show('idle')
  }
  function stop(){
    clearTimeout(timer)
    if(state==='playing')show('saved')
    else if(state==='recording'||state==='armed')reset()
  }
  toggle.onclick=()=>{
    if(state==='idle')show('armed')
    else if(state==='recording')finish()
    else if(state==='saved')play()
    else stop()
  }
  clear.onclick=reset
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  return {add,reset,get state(){return state}}
}
