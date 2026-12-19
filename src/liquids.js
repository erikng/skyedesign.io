import {settings} from './recipes.js'
const {sin,cos,PI,min,max,abs,exp,sqrt}=Math
const tau=PI*2
const sat=x=>min(1,max(0,x))
const ease=t=>sat(t)**2*(3-2*sat(t))
const colors=['#ff8a68','#fbd070','#f478bb','#b7a2ff']
const day=['#ba3d13','#854d09','#ac1262','#4939ae']

// The dropper and concentrate bottle are drawn in local coordinates along
// their axes. Liquid travels vertically after clearing the tip.
function along(x,y,a,d,r){
  return [x+d*cos(a)+r*sin(a),y-d*sin(a)+r*cos(a)]
}
export function liquids(){
  let elapsed=0,hit=4,blend=4,drop=4,paused=false,spin=0
  let step=3,preset=0,ingredient=0,previous=0,batch=[],added=[],done=false
  let aim=0,level=0,stir=0,light=false
  const airborne=[]
  const summary=document.querySelector('#blossom output')
  const instruction=document.querySelector('#dose')
  const tip=document.querySelector('#gesture')
  function list(){
    const shades=light?day:colors
    summary.replaceChildren()
    batch.forEach(([name,n],i)=>{
      if(!n)return
      const span=document.createElement('span')
      span.textContent=name+' '+added[i]+'/'+n
      if(ingredient===i&&!done)span.style.color=shades[i]
      summary.append(span,document.createTextNode(' '))
    })
    instruction.textContent=done?'Recipe complete. Tap to start over.':'Tap or hold to add '+batch[ingredient][0].toLowerCase()+'.'
    tip.setAttribute('aria-label',done?'Start a new batch':'Add a drop of '+batch[ingredient][0].toLowerCase())
  }
  function reset(){
    batch=settings(1,step,preset).data
    added=batch.map(()=>0)
    previous=ingredient=batch.findIndex(([,n])=>n>0)
    done=false;drop=4;hit=4
    list()
  }
  function set(page,amount,isLight,entering=true){
    light=isLight
    step=Math.floor(amount/2);preset=amount%2
    stir=0;aim=0;airborne.length=0
    if(page===2)reset()
    if(page===3){blend=4;if(entering||paused)level=step}
  }
  function dose(){
    if(done){reset();return}
    if(!paused&&drop<.38)airborne.push({age:drop,x:-.104+.061*aim,ink:previous})
    previous=ingredient
    added[ingredient]++
    const next=batch.findIndex(([,n],i)=>added[i]<n)
    done=next<0
    if(!done)ingredient=next
    drop=0
    list()
  }
  function tap(page){
    if(page===2)dose()
    if(page===3){blend=0;if(paused)stir=1-stir}
    return !done
  }
  function tick(page,dt,time,x,held,stop,isLight){
    paused=stop;elapsed=time;light=isLight
    if(page!==2&&page!==3)return
    aim+=(max(-.4,min(.4,x))-aim)*(1-exp(-dt*6))
    for(const bead of airborne)bead.age+=dt
    while(airborne.length&&airborne[0].age>=.38){airborne.shift();hit=0}
    const before=drop
    drop+=dt;hit+=dt;blend+=dt
    if(before<.38&&drop>=.38)hit=0
    if(page===3){
      const strength=held?1:exp(-1.65*blend)
      stir+=(strength-stir)*(1-exp(-dt*9))
      level+=(step-level)*(1-exp(-dt*5))
      spin+=stir*dt*5
    }
  }
  function ink(page,k){
    if(page!==2)return null
    const shade=light?day:colors
    if(k>=50&&k<92)return shade[k>=76&&drop<.38?previous:ingredient]
    if(k>=92&&hit<.85&&abs((k-92)/90-hit*1.2)<.07)return shade[previous]
    return null
  }
  function weight(page,k){
    if(page===2){
      if(k<27)return 1.47
      if(k<48)return 1.20
      if(k<76)return 1.16
      if(k<92)return 1.28
      return 1.04+exp(-100*((k-92)/90-hit*1.2)**2)
    }
    if(k<32)return 1.27
    if(k<48)return 1
    if(k<64)return 1.4+stir*.45
    if(k<92)return 1.28
    return 1.02
  }
  function blossom(k,v,t){
    const time=elapsed
    const x=-.104+.061*aim,y=.024
    const angle=.977+.024*sin(.77*time)+aim*.15
    const squeeze=paused?0:exp(-drop*8)
    if(k<27){
      // Bulb with a rounded top, flattened slightly during the squeeze.
      const u=k/26, h=.5-.5*cos(t)
      const r=(.063+.022*sin(PI*h))*(1-.13*squeeze)
      const cap=sqrt(sat((1-h)*2.9)*(2-sat((1-h)*2.9)))
      const side=sin(t)>=0?1:-1
      const m=cos(u*PI*.88+.25*sin(4*h+time*.8))
      return along(x,y,angle,.39+h*(.224+.01*squeeze),
        r*cap*(m*.83+side*.17)+.002*sin(7*h+u*8+time))
    }
    if(k<48){
      const u=(k-27)/20,w=.099+.008*cos(2*PI*u)
      return along(x,y,angle,.303+.094*u+.014*sin(t),w*cos(t))
    }
    if(k<76){
      const u=(k-48)/27,h=.5-.5*cos(t),side=sin(t)>=0?1:-1
      const bore=.011+.024*ease((h-.08)*11)
      const f=sin(PI*h)
      const trace=side*(.48+.49*cos(u*PI))+.38*f*sin(time*2.1+5*h+u*5)
      const offset=k<53?side*(1.05-.035*(k-48)):trace
      return along(x,y,angle,h*.31,bore*offset)
    }
    if(k<92){
      const u=(k-76)/15
      const fall=paused?0:sat(drop/.38)
      const grow=paused||fall<1?1:ease((drop-.38)/.19)
      const r=(.034+.004*sin(time*2.2))*grow
      const cy=y+.062*grow+.223*fall*fall*(fall<1?1:0)
      const stretch=1+.32*max(0,cos(t))*(1-fall)
      return [x+r*sin(t)*(1-.42*cos(t)*(1-fall))*(.48+.52*u),cy-r*1.39*cos(t)*stretch]
    }
    // Concentric ripples start where the falling drop meets the surface.
    const u=(k-92)/89,p=t+u*.13
    const ring=exp(-64*(u-hit*1.2)**2)
    const phase=18*u-time*2.8
    const r=.029+.419*u
    const wave=.009*sin(phase+2*t)+.005*sin(7*t+phase*.65)
    const splash=.055*ring*(1-u)*(.8+.24*cos(7*p))
    return [x+r*cos(p)+.013*u*sin(4*p-time),
      .308+.303*r*sin(p)+wave+.014*cos(phase)-splash]
  }
  function water(k,v,t){
    const time=elapsed
    const x=-.043+aim*.064,y=-.162
    const angle=.424+.028*sin(time*.73)+.105*stir
    const surface=.155-.015*(level-3)
    const streamX=x-.112-.02*stir
    if(k<32){
      // The first traces follow the bottle from lip to shoulder to base.
      const u=k/31,h=.5-.5*cos(t)
      const side=sin(t)>=0?1:-1
      const neck=.04+.086*ease((h-.19)*6)
      const r=neck*(1-.115*ease((h-.94)*16))
      const curve=k<6?1-.017*k:
        .46+.44*cos(PI*u)+.14*sin(9*h-time*1.6+u*6)*sin(PI*h)
      const across=side*r*curve
      const depth=.459*h+.016*sin(t)
      return along(x,y,angle,depth,across)
    }
    if(k<48){
      const lip=k<39
      const d=lip?.01*(k-32):.43+.004*(k-39)
      return along(x,y,angle,d+(lip?.01:.029)*sin(t),(lip?.046:.118)*cos(t))
    }
    if(k<64){
      // A continuous ribbon of concentrate follows a short ballistic arc.
      const u=(k-48)/15-.5,h=t/tau
      const spread=(.032+.019*stir)*(1-.61*h)
      return [x+(streamX-x)*h+spread*u+.004*sin(9*h-time*5+5*u)+.005*(1-h),
        y-.006+h*(.074+.005*u)+h*h*(surface-y-.062)+.011*u]
    }
    const center=-.145
    if(k<76){
      const rim=k<70
      const dy=rim?-.011+(k-64)*.003:.422+(k-70)*.004
      return [center+(rim?.252:.202)*cos(t),dy+(rim?.059:.048)*sin(t)]
    }
    if(k<92){
      const h=t/tau,r=.25-.05*h
      const u=(k-76)/15
      const side=k%2?1:-1
      return [center+side*(r-.018*u*u),.432*h+.025*sin(t)*u]
    }
    const u=(k-92)/89
    const top=u<.24,z=top?0:(u-.24)/.76
    const depth=surface+z*(.415-surface)
    const radius=(.242-depth*.116)*(top?.08+.92*u/.24:1)
    const phase=3*t+10*u-time*1.91-spin
    const wave=(.009+stir*.013)*sin(phase)+.008*cos(t*2+5*u+time*1.7)
    const curl=sin(z*PI)*(.021+.052*stir)*sin(2*t+11*z-time*2.3)
    return [center+radius*cos(t),depth+.242*radius*sin(t)+wave+curl]
  }
  function splashes(ctx,unit){
    if(paused)return
    ctx.save()
    ctx.scale(unit,unit)
    const palette=light?day:colors
    for(const bead of airborne){
      ctx.strokeStyle=palette[bead.ink];ctx.lineWidth=.0022
      const y=.086+.223*(bead.age/.38)**2
      for(let i=0;i<4;i++){
        ctx.beginPath()
        ctx.ellipse(bead.x,y,.025-.004*i,.036,0,0,tau)
        ctx.stroke()
      }
    }
    if(hit<.47){
      const t=hit/.47
      ctx.fillStyle=palette[previous]
      ctx.globalAlpha=.85*(1-t*t)
      for(let j=0;j<22;j++){
        const a=j*2.39996, q=.45+.55*sin(5*j)**2
        const x=-.104+.061*aim+t*cos(a)*.23*q
        const y=.307+t*sin(a)*.07*q-.49*q*t*(1-t)
        ctx.beginPath();ctx.arc(x,y,.002+.003*q,0,tau);ctx.fill()
      }
    }
    ctx.restore()
  }
  return {set,tap,tick,ink,weight,blossom,water,splashes,refresh(isLight){light=isLight;list()}}
}
