import {switches} from './switches.js'
import {liquids} from './liquids.js'

// Each line has the same number of samples across all four drawings. This
// lets a visitor reverse a transition or pick a different app halfway through.
const {PI, cos, sin, min, max, abs, sqrt, exp} = Math
const tau=PI*2
const clamp=x=>min(1,max(0,x))
const ease=x=>x*x*(3-2*x)
const mix=(a,b,x)=>a+(b-a)*x
const inks=[
  ['#5241fa','#4976ff','#89eeff','#7763fc','#ec64ad','#ff622d','#ffc793'],
  ['#4628d2','#5347eb','#68baff','#c28bff','#5236e1','#bd67fe','#e4baff'],
  ['#9c226b','#ed3983','#fa5951','#ff9637','#ffdb92','#fe7353','#ff3981'],
  ['#1228ca','#1858ff','#36bee4','#82fff1','#1a95ff','#4f55fc','#70daff']
]
const darkInks=[
  ['#3b18c4','#245df6','#169cd3','#7151e1','#d83584','#fa491d','#f78e24'],
  ['#210385','#6134f1','#059bf9','#9425fc','#4240a3','#862ff1','#8235b6'],
  ['#761848','#dc0351','#e1321e','#ed7c21','#ed9e14','#e9461c','#dd0060'],
  ['#1817ab','#144af4','#008caf','#0bbfb5','#1b81fc','#4f25ce','#307cbd']
]
// The S is an open spine. The other columns give the twist of the two
// edges of the light across it. Values are relative to the artwork size.
const spine=[
 [ 418,-426,  0,  0,  0,  0],
 [ 215,-335, 32, 64, 17, 52],
 [-109,-299, 18,108,-69, 46],
 [-297,-155, 88, 20,-27, 81],
 [-190, -57, 36,-55, 64, 10],
 [   0,   0, 21,-96,-29,-52],
 [ 197,  63, -5,-85,-55,-69],
 [ 304, 158,-92,-33, 41,-37],
 [ 107, 303,-17,112, 57, 49],
 [-209, 341,  3, 84,-36,-28],
 [-429, 417,  0,  0,  0,  0]
]
function spline(t,k){
  const p=t*(spine.length-1),j=Math.floor(p),u=p-j
  const at=n=>spine[max(0,min(spine.length-1,n))][k]
  const a=at(j-1),b=at(j),c=at(j+1),d=at(j+2)
  return (b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*(b-c)+d-a))))/1000
}

const N=192, count=182
const coords=new Float32Array((N+1)*count*2)
const last=new Float32Array(coords.length)
const curve=Array.from({length:N+1},(_,j)=>Array.from({length:6},(_,k)=>spline(j/N,k)))

export function design(canvas){
  const ctx=canvas.getContext('2d',{alpha:true})
  if(!ctx) return
  let seed=1432
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const threads=Array.from({length:count},(_,i)=>{
    const v=(i+.45*rnd())/count
    const stray=i%7===0
    const bold=i%23===1
    return {v,phase:rnd()*tau,wild:stray?1+rnd()*1.05:1,
      opacity:stray?.07+rnd()*.16:bold?.88:.13+rnd()*.34,
      size:bold?1.38:.42+rnd()*.62,skip:rnd()*.094}
  })
  const sparks=Array.from({length:2250},()=>({
    row:Math.floor(rnd()*count),u:rnd(),rate:.012+.05*rnd(),radius:.3+rnd()**5*1.25,
    angle:rnd()*tau,offset:rnd()**3*.106,level:rnd()
  }))
  let page=0,prevPage=0,progress=1,time=0,light=false,paused=false
  let X=0,Y=0,unit=1,pixel=1,w=1,h=1,shader,oldShader
  let frame,stamp=0,impulse=0
  let aimX=0,aimY=0,px=0,py=0,hover=0,gather=0,attend=false,hold=false,originX=0,originY=0,dragging=false
  const pulses=[]
  const gesture=document.querySelector('#gesture')
  const sizes=[.952,.728,.912,.922]
  let previousFit=1
  const keys=switches(()=>{
    if(paused){keys.tick(0,true);draw()}
  })
  const liquidsArt=liquids()
  const rack=document.querySelector('#switches')
  const glow=document.createElement('canvas')
  const soft=glow.getContext('2d')
  const small=matchMedia('(max-width:760px),(max-aspect-ratio:4/5)')
  function palette(index){
    const color=ctx.createLinearGradient(0,unit*.435,0,-unit*.44)
    ;(light?darkInks:inks)[index].forEach((s,j)=>color.addColorStop(j/6,s))
    return color
  }
  function positionKeys(){
    const side=unit*sizes[1]
    keys.position(X,Y-side*.055,side*keys.fit())
  }
  function resize(){
    const box=canvas.getBoundingClientRect(),area=gesture.getBoundingClientRect()
    w=box.width;h=box.height
    const scale=min(2,window.devicePixelRatio||1,sqrt(3000000/max(1,w*h)))
    pixel=scale
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
    glow.width=Math.ceil(w*.24);glow.height=Math.ceil(h*.24)
    sizes[1]=small.matches?.79:.728
    X=area.x-box.x+area.width*.5;Y=area.y-box.y+area.height*.5
    unit=small.matches?min(w*.97,h*1.02):min(area.width*1.07,area.height*1.05)
    shader=palette(page);oldShader=palette(prevPage)
    if(page===1)positionKeys()
    if(w&&h)draw()
  }
  function ribbon(v,j,t,thread,i){
    const q=curve[j],u=j/N, f=sin(u*PI)
    const a=tau*v+2.3*sin(u*5.3+time*.31)+.3*time
    const r=thread.wild*(.95+.14*sin(time*.66+u*8+v*14)+.045*cos(u*19-v*9))
    const l=cos(a)*r,b=sin(a)*r
    const twist=f*(.017+.014*sin(time*.74+7*u))
    coords[i]=q[0]+l*q[2]+b*q[4]+twist*sin(13*u+v*11+time*.58)+.022*sin(7*u+.48*time)
    coords[i+1]=q[1]+l*q[3]+b*q[5]+twist*cos(10*u-6*v-time*.5)+.028*cos(10*u-.48*time)
  }
  function draw(){
    if(!w||!h||!canvas.width||!canvas.height)return
    ctx.setTransform(pixel,0,0,pixel,0,0)
    ctx.clearRect(0,0,w,h)
    const morph=progress<1, q=ease(progress)
    const centerY=Y-unit*sizes[1]*.055*mix(prevPage===1?1:0,page===1?1:0,q)
    ctx.translate(X,centerY)
    ctx.globalCompositeOperation=light?'multiply':'lighter'
    const energy=sin(q*PI)
    const trace=page===2?liquidsArt.blossom:liquidsArt.water
    const stride=(N+1)*2
    const target=sizes[page]*(page===1?keys.fit():1)
    const breathing=mix(sizes[prevPage]*previousFit,target,q)+(page===0?.019*sin(time*.52)+impulse*.025:0)
    if(page===1)keys.core(ctx,unit*breathing,light,prevPage===1?1:ease(clamp((progress-.52)/.48)))
    const tilt=hover*px*.16
    for(let k=0;k<count;k++){
      const th=threads[k],v=th.v
      const fraction=morph?ease(clamp(progress*1.45-v*.45)):1
      const scatter=energy*(page===prevPage?.015:.054)
      const gap=Math.floor((page===0?fraction:prevPage===0?1-fraction:0)*th.skip*N)
      const layer=sin(tau*v+time*.3)
      ctx.beginPath()
      const base=k*stride
      for(let j=0;j<=N;j++){
        const i=base+2*j,t=j/N*tau
        if(page===0)ribbon(v,j,t,th,i)
        else{
          const point=page===1?keys.contour(k,count,t):trace(k,v,t)
          coords[i]=point[0];coords[i+1]=point[1]
        }
        if(morph){
          coords[i]=mix(last[i],coords[i],fraction)+scatter*sin(t+v*6)
          coords[i+1]=mix(last[i+1],coords[i+1],fraction)+scatter*cos(t*2-v*8)
        }
        let x=coords[i],y=coords[i+1]
        if(!page&&hover>.002){
          const dx=px-x,dy=py-y,r2=dx*dx+dy*dy
          const pull=hover*(.32+gather*.64)/(1+r2*(48-26*gather))
          x+=dx*pull-dy*pull*(.65+gather)+tilt*layer*.35
          y+=dy*pull+dx*pull*(.65+gather)+py*.047*layer*hover
        }
        for(let l=0;l<pulses.length;l++){
          const b=pulses[l],dx=x-b.x,dy=y-b.y,r=sqrt(dx*dx+dy*dy)+.0001
          const a=(r-b.age*.68)*10
          if(abs(a)<3){
            const p=.13*(1-b.age/1.32)*exp(-a*a)/r
            x+=dx*p;y+=dy*p
          }
        }
        x*=unit*breathing;y*=unit*breathing
        points[i]=x;points[i+1]=y
        if(j>=gap&&j<=N-gap)ctx.lineTo(x,y)
      }
      const custom=page===1?keys.tint(k,count,light):liquidsArt.ink(page,k)
      ctx.strokeStyle=morph&&v>q?oldShader:custom||shader
      const weight=page===1?keys.intensity(k,count):page?liquidsArt.weight(page,k):1
      ctx.globalAlpha=min(1,(page===1?.14+th.opacity*.65:th.opacity)*(light?.86:.91)*(1-.42*energy)*weight)
      ctx.lineWidth=th.size*min(1.35,max(.72,unit/655))
      ctx.stroke()
    }
    ctx.globalAlpha=1
    if(page===2&&progress===1)liquidsArt.splashes(ctx,unit*breathing)
    if(!light&&soft){
      soft.clearRect(0,0,glow.width,glow.height)
      soft.drawImage(canvas,0,0,glow.width,glow.height)
      ctx.save()
      ctx.filter='blur('+min(26,unit*.025)*pixel+'px)'
      ctx.globalAlpha=.71
      ctx.drawImage(glow,-X,-centerY,w,h)
      ctx.restore()
    }
    ctx.fillStyle=light?'#353080':'#fff5ed'
    for(let i=0;i<sparks.length;i++){
      const sp=sparks[i],u=(sp.u+time*sp.rate)%1
      const j=u*N|0,f=u*N-j,b=sp.row*stride+j*2
      const drift=sp.offset*unit*(1+energy+gather*.43),a=sp.angle+time*.34
      const x=mix(points[b],points[b+2],f)+drift*cos(a)
      const y=mix(points[b+1],points[b+3],f)+drift*sin(a)
      const r=sp.radius*max(.7,unit/680)
      ctx.globalAlpha=(.18+sp.level*.72)*(.68+.31*sin(time*1.7+sp.angle))*sin(PI*u)
      ctx.fillRect(x,y,r,r)
    }
    ctx.globalAlpha=1
    ctx.globalCompositeOperation='source-over'
  }
  const points=new Float32Array(coords.length)
  function run(now){
    frame=0
    if(document.hidden||paused)return
    const dt=min(.05,max(0,(now-stamp)/1000))
    stamp=now
    time+=dt
    progress=min(1,progress+dt*(page===prevPage?1.75:1.15))
    hover=mix(hover,attend?1:0,1-exp(-6*dt))
    gather=mix(gather,hold?1:0,1-exp(-9*dt))
    px=mix(px,aimX,1-exp(-10*dt));py=mix(py,aimY,1-exp(-10*dt))
    impulse*=exp(-5*dt)
    for(const wave of pulses)wave.age+=dt
    while(pulses.length&&pulses[0].age>1.32)pulses.shift()
    if(page===1)keys.tick(dt,false)
    if(page>1)liquidsArt.tick(page,dt,time,px*hover,hold&&!dragging,false,light)
    draw()
    start()
  }
  function start(){
    if(!frame&&!paused&&!document.hidden)frame=requestAnimationFrame(run)
  }
  function aim(e){
    const b=canvas.getBoundingClientRect()
    aimX=(e.clientX-b.left-X)/unit;aimY=(e.clientY-b.top-Y)/unit
    if(!attend){px=aimX;py=aimY}
    attend=true
  }
  function pulse(x=0,y=0){
    if(paused)return
    if(pulses.length>=3)pulses.shift()
    pulses.push({x,y,age:0});impulse=1
  }
  let dosingTimer
  function cancelDose(){clearTimeout(dosingTimer)}
  function dispense(){
    if(page!==2)return
    const more=liquidsArt.tap(2)
    if(paused)draw()
    if(more&&hold&&!dragging)dosingTimer=setTimeout(dispense,520)
  }
  gesture.addEventListener('pointermove',e=>{
    if(hold && Math.hypot(e.clientX-originX,e.clientY-originY)>7)dragging=true
    if(dragging)cancelDose()
    aim(e)
  })
  gesture.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    aim(e);hold=true;dragging=false;originX=e.clientX;originY=e.clientY
    gesture.setPointerCapture(e.pointerId)
    if(page===2)dispense()
  })
  gesture.addEventListener('pointerleave',()=>{if(!hold)attend=false})
  gesture.addEventListener('lostpointercapture',e=>{hold=false;cancelDose();if(e.pointerType!=='mouse')attend=false})
  gesture.addEventListener('click',e=>{
    if(page>1){
      if((page===2&&!e.detail)||page===3)liquidsArt.tap(page)
      if(paused)draw()
      return
    }
    if(!e.detail){pulse();return}
    pulse(aimX,aimY)
    if(dragging)e.preventDefault()
  })
  window.addEventListener('blur',()=>{cancelDose();hold=attend=false})
  document.addEventListener('visibilitychange',start)
  new ResizeObserver(resize).observe(canvas)
  resize()
  return {
    setPage(next,amount){
      last.set(coords)
      previousFit=page===1?keys.fit():1
      prevPage=page;page=next;progress=paused?1:0
      cancelDose()
      rack.hidden=page!==1
      keys.set(page===1?amount:-1)
      liquidsArt.set(page,amount,light)
      liquidsArt.tick(page,0,time,0,false,paused,light)
      attend=hold=false;hover=0
      pulses.length=0
      resize()
    },
    change(amount){
      if(page===1){
        previousFit=keys.fit()
        last.set(coords);prevPage=page;oldShader=shader
        progress=paused?1:0
        keys.set(amount)
        positionKeys()
      }
      if(page>1){cancelDose();liquidsArt.set(page,amount,light,false)}
      draw()
    },
    paper(isLight){
      light=isLight
      if(page===2)liquidsArt.refresh(light)
      resize()
    },
    pause(stop){
      paused=stop
      if(stop){
        cancelAnimationFrame(frame);frame=0;progress=1
        hover=gather=impulse=0;pulses.length=0
        if(page===1)keys.tick(0,true)
        liquidsArt.tick(page,0,time,0,false,true,light)
        draw()
      }else start()
    }
  }
}
