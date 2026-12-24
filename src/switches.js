import {lamp,tickLight,illuminate,halo,edge,reflection} from './chromatic.js'
import {layouts} from './recipes.js'
import {instrument} from './notes.js'
import {tuning} from './tuning.js'
import {looper} from './loop.js'

export function switches(redraw){
  const rack=document.querySelector('#switches')
  const sound=document.querySelector('#sound')
  const status=document.querySelector('#factory output')
  const audio=instrument()
  const noteFor=tuning()
  const angle=-.095,C=Math.cos(angle),S=Math.sin(angle),squash=.93
  const pointers=new Map(),mapping=new Map()
  let cells=[],clicks=0,audible=true,current=-1,hint=''
  const loop=looper(index=>{
    const cell=cells[index]
    if(!cell)return
    const replay=Symbol()
    cell.press(replay,true)
    setTimeout(()=>{if(cells[index]===cell)cell.release(replay)},90)
  },report)
  function report(){
    const msg={
      idle:clicks?clicks+(clicks===1?' click':' clicks'):'Tap a pad or use '+hint+'.',
      armed:'Play your first note to start.',
      recording:'Tap “Loop it” on the next downbeat.',
      playing:'Play along with your loop.',
      saved:'Your loop is paused.'
    }
    status.textContent=msg[loop.state]
  }
  sound.onclick=()=>{
    audible=!audible
    audio.enable(audible)
    sound.setAttribute('aria-pressed',String(audible))
    sound.title=audible?'Sound on':'Sound off'
    sound.querySelector('span').textContent=sound.title
  }
  function endPointer(e){
    pointers.get(e.pointerId)?.release(e.pointerId)
    pointers.delete(e.pointerId)
  }
  function set(index){
    if(current===index)return
    audio.silence()
    loop.reset()
    mapping.clear()
    pointers.clear()
    current=index
    clicks=0
    rack.replaceChildren()
    cells=[]
    if(index<0)return
    const [cols,rows]=layouts[index]
    const keyboard=['1234','QWER','ASDF','ZXCV'].slice(-rows).map(s=>s.slice(0,cols))
    hint=keyboard.join(' / ')
    report()
    for(let i=0;i<cols*rows;i++){
      const button=document.createElement('button')
      const col=i%cols,row=Math.floor(i/cols)
      const key=keyboard[row][col]
      let note
      const cell={button,down:false,travel:0,age:2,over:false,hover:0,light:lamp(col,row,cols,rows),
        x:(col-(cols-1)/2)/cols,y:(row-(rows-1)/2)/cols}
      const owners=new Set()
      cells.push(cell)
      mapping.set((row===0&&rows===4?'Digit':'Key')+key,cell)
      button.type='button'
      button.setAttribute('aria-label','Switch '+(i+1)+', key '+key)
      button.setAttribute('aria-keyshortcuts',key)
      cell.press=(id,auto=false)=>{
        if(owners.has(id))return
        owners.add(id)
        cell.down=true;cell.age=0;cell.light.heat=1
        note=noteFor(i,cols,rows)
        audio.play(note,true)
        if(!auto){
          clicks++
          loop.add(i)
          report()
        }
        redraw()
      }
      cell.release=id=>{
        if(!owners.delete(id))return
        cell.down=!!owners.size
        if(!cell.down)audio.play(note,false)
        redraw()
      }
      cell.reset=()=>{owners.clear();cell.down=false;cell.over=false;cell.age=2;cell.light.echo=cell.light.heat=0}
      button.onpointerenter=()=>{cell.over=true}
      button.onpointerleave=()=>{cell.over=false}
      button.onpointerdown=e=>{
        if(e.button!==0)return
        button.setPointerCapture(e.pointerId)
        pointers.set(e.pointerId,cell)
        cell.press(e.pointerId)
      }
      button.onpointermove=e=>{
        if(!pointers.has(e.pointerId))return
        const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('#switches button')
        const next=cells.find(c=>c.button===hit)
        if(!next||next===pointers.get(e.pointerId))return
        pointers.get(e.pointerId).release(e.pointerId)
        pointers.set(e.pointerId,next)
        next.press(e.pointerId)
      }
      button.onpointerup=button.onpointercancel=button.onlostpointercapture=endPointer
      button.onblur=()=>cell.release('keyboard')
      button.onkeydown=e=>{
        if(e.key===' '||e.key==='Enter'){
          e.preventDefault()
          if(!e.repeat)cell.press('keyboard')
        }
      }
      button.onkeyup=e=>{
        if(e.key===' '||e.key==='Enter'){e.preventDefault();cell.release('keyboard')}
      }
      button.onclick=e=>{
        if(e.detail===0&&!cell.down){cell.press('assist');cell.release('assist')}
      }
      rack.append(button)
    }
  }
  window.addEventListener('keydown',e=>{
    if(current<0||e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.isComposing)return
    if(e.target.matches('select,input:not([type=radio]),textarea,[contenteditable]'))return
    const pad=mapping.get(e.code)
    if(!pad)return
    e.preventDefault()
    pad.press(e.code)
  })
  window.addEventListener('keyup',e=>mapping.get(e.code)?.release(e.code))
  function resetHeld(){
    pointers.clear()
    for(const cell of cells)cell.reset()
    if(current>=0)redraw()
  }
  window.addEventListener('blur',resetHeld)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){resetHeld();audio.silence()}
  })

  // Leave room for the reflection below the deeper single-pad housing.
  function fit(){
    if(!cells.length)return 1
    const [cols,rows]=layouts[current]
    return cols!==rows?1:1-.13*(1/cols-.25)
  }
  function position(X,Y,side){
    if(!cells.length)return
    const cols=layouts[current][0]
    for(const cell of cells){
      const x=cell.x,y=(cell.y-.028/cols)*squash
      const style=cell.button.style
      style.left=X+side*(C*x-S*y)+'px'
      style.top=Y+side*(S*x+C*y)+'px'
      style.width=side*.975/cols+'px'
      style.height=side*.975*squash/cols+'px'
      style.transform='translate(-50%,-50%) rotate('+angle+'rad)'
    }
  }
  function tick(dt,paused){
    for(const cell of cells){
      cell.age+=dt
      tickLight(cell,dt,paused)
      const pressed=cell.down||(!paused&&cell.age<.075)
      cell.travel+=((pressed?1:0)-cell.travel)*(paused?1:1-Math.exp(-dt*(pressed?65:26)))
      cell.hover+=((cell.over?1:0)-cell.hover)*(1-Math.exp(-dt*12))
    }
  }
  // The silhouette stays fixed. Only the inner loops move down the stem.
  function contour(k,total,t){
    const [cols,rows]=layouts[current]
    const frame=k<14
    const u=(k-14)/(total-14)*cells.length
    const cell=frame?null:cells[Math.floor(u)]
    const z=frame?k/13:u%1
    let x=0,y=0,w,h,r
    if(frame){
      w=.5+.035/cols;h=rows*.5/cols+.035/cols
      y=(.082-.102*z)/cols;r=.14/cols
    }else{
      const face=Math.min(1,z/.53)
      const inset=.458-.073*face-.105*Math.pow(Math.max(0,(z-.53)/.47),1.65)
      w=h=inset/cols
      x=cell.x;y=cell.y+(.036-.134*face+.114*cell.travel*face)/cols
      r=(.099-.045*z)/cols
    }
    // Constant corner radii instead of rotating or twisting the faces.
    const a=t/(Math.PI/2),q=Math.floor(a)%4,f=a%1
    const sx=q===0||q===3?1:-1,sy=q<2?1:-1
    const corner=(q+Math.min(1,2*f))*Math.PI/2
    x+=sx*(w-r)+r*Math.cos(corner)
    y+=sy*(h-r)+r*Math.sin(corner)
    if(f>.5){
      if(q%2)y-=sy*(h-r)*(4*f-2)
      else x-=sx*(w-r)*(4*f-2)
    }
    y*=squash
    return [C*x-S*y,S*x+C*y]
  }
  // Paint the face and the common plate beneath the animated contours.
  // Use their same local coordinates, so the cap fill follows every press.
  function core(ctx,side,light,opacity){
    if(!cells.length||opacity<=0)return
    const [cols,rows]=layouts[current],pitch=side/cols
    ctx.save()
    ctx.globalCompositeOperation='source-over'
    ctx.rotate(angle)
    ctx.scale(pitch,pitch*squash)
    const line=Math.max(.008,1.18/pitch)
    const ink=light?'#211661':'#6a5bab'
    function plate(x,y,w,h,r,fill,stroke,strength,lw=line){
      ctx.beginPath()
      ctx.roundRect(x-w/2,y-h/2,w,h,r)
      ctx.globalAlpha=opacity*strength
      ctx.fillStyle=fill
      ctx.fill()
      if(stroke){
        ctx.lineWidth=lw
        ctx.strokeStyle=stroke
        ctx.stroke()
      }
    }
    const tones=light?['#7f49da','#5a44cc','#2a69d9','#4936bc']:['#a16aff','#754bfc','#468cfc','#463cd5']
    const face=ctx.createLinearGradient(0,-rows/2,0,rows/2)
    tones.forEach((color,i)=>face.addColorStop(i/3,color))
    plate(0,.082,cols+.07,rows+.07,.14,light?'#6f68ac':'#302953',ink,light?.74:.37)
    plate(0,-.02,cols+.07,rows+.07,.14,light?'#dddaf1':'#111024',ink,light?1:.76)
    for(const cell of cells){
      const x=cell.x*cols,y=cell.y*cols
      const cy=y-.098+.114*cell.travel
      plate(x,y+.036,.916,.916,.099,light?'#413682':'#0c0b23',ink,light?.46:.28)
      plate(x,cy,.775,.775,.073,light?'#f4f3fe':'#0c0b1c',ink,light?.98:.83)
      plate(x,cy,.772,.772,.07,face,null,(light?.18:.038)+.06*cell.hover)
      plate(x,cy,.572,.572,.056,face,light?'#372276':'#a392ff',light?.13:.026,line*.76)
      illuminate(ctx,cell,x,cy,light,opacity)
    }
    for(const cell of cells){
      halo(ctx,cell,cell.x*cols,cell.y*cols-.098+.114*cell.travel,light,opacity)
    }
    reflection(ctx,cells,cols,rows,light,opacity)
    ctx.restore()
  }

  function intensity(k,total){
    if(k<14)return k===0||k===13?1.42:.42
    const u=(k-14)/(total-14)*cells.length
    const cell=cells[Math.floor(u)]
    const face=(u%1)>.50
    return (face?1.6:.58)*(1+current*.16)*(1+.48*cell.hover+.6*cell.light.heat)
  }
  function tint(k,total,light){
    if(k<14)return null
    const u=(k-14)/(total-14)*cells.length
    const cell=cells[Math.floor(u)]
    if(u%1<.52&&cell.light.heat<.06)return null
    return edge(cell,light)
  }
  return {set,fit,position,tick,contour,intensity,tint,core}
}
